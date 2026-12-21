import SwiftUI
import WebKit

@main
struct RiverApp: App {
    var body: some Scene {
        WindowGroup {
            ZStack {
                Color(red: 0.047, green: 0.063, blue: 0.075).ignoresSafeArea()
                TableView()
            }.preferredColorScheme(.dark)
        }
    }
}

struct TableView: UIViewRepresentable {
    func makeCoordinator() -> Bridge { Bridge() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        let controller = config.userContentController
        controller.add(context.coordinator, name: "saveRiver")
        let saved = UserDefaults.standard.string(forKey: "riverState") ?? ""
        let encoded = Data(saved.utf8).base64EncodedString()
        let script = """
        window.riverState = new TextDecoder().decode(Uint8Array.from(atob('\(encoded)'), c => c.charCodeAt(0)));
        """
        controller.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        view.isOpaque = false
        view.backgroundColor = .clear
        view.scrollView.contentInsetAdjustmentBehavior = .never
        context.coordinator.load(view)
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}

    @MainActor final class Bridge: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
        func load(_ view: WKWebView) {
            guard let root = Bundle.main.resourceURL?.appendingPathComponent("dist"),
                  let html = try? String(contentsOf: root.appendingPathComponent("index.html"), encoding: .utf8),
                  let odds = try? Data(contentsOf: root.appendingPathComponent("odds.js")) else {
                view.loadHTMLString("<h1>Missing River files. Rebuild the app with the dist folder.</h1>", baseURL: nil)
                return
            }
            // Local file URLs cannot reliably launch workers on iOS.
            let source = odds.base64EncodedString()
            let bootstrap = """
            <script>
            const oddsBytes = Uint8Array.from(atob('\(source)'), c => c.charCodeAt(0))
            window.riverWorkerURL = URL.createObjectURL(new Blob([oddsBytes],{type:'text/javascript'}))
            </script>
            """
            let entry = html.replacingOccurrences(of: "<script src=odds.js>", with: bootstrap + "<script src=odds.js>")
            // Inline bundled scripts so no file URL permissions or network requests are needed.
            var page = entry
            for name in ["odds.js", "positions.js", "app.js"] {
                guard let code = try? String(contentsOf: root.appendingPathComponent(name), encoding: .utf8) else {
                    view.loadHTMLString("<h1>Missing \(name)</h1>", baseURL: nil)
                    return
                }
                page = page.replacingOccurrences(of: "<script src=\(name)></script>", with: "<script>\(code)</script>")
            }
            if let texture = try? Data(contentsOf: root.appendingPathComponent("noise.svg")) {
                page = page.replacingOccurrences(of: "url(noise.svg)", with: "url(data:image/svg+xml;base64,\(texture.base64EncodedString()))")
            }
            view.loadHTMLString(page, baseURL: nil)
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.frameInfo.isMainFrame, let state = message.body as? String,
                  state.utf8.count < 1_000_000 else { return }
            UserDefaults.standard.set(state, forKey: "riverState")
        }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            decisionHandler(action.request.url?.scheme == "about" ? .allow : .cancel)
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            webView.configuration.userContentController.removeAllUserScripts()
            let saved = UserDefaults.standard.string(forKey: "riverState") ?? ""
            let source = "window.riverState=new TextDecoder().decode(Uint8Array.from(atob('\(Data(saved.utf8).base64EncodedString())'),c=>c.charCodeAt(0)))"
            webView.configuration.userContentController.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
            load(webView)
        }

        func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                     initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
            guard var host = webView.window?.rootViewController else { completionHandler(); return }
            while let presented = host.presentedViewController { host = presented }
            let alert = UIAlertController(title: "River", message: message, preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
            host.present(alert, animated: true)
        }
    }
}
