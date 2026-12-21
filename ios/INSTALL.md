# Install River on your iPhone

River requires iOS 17 or later. Keep this folder next to dist. The build includes the game files directly, so edits in VS Code are picked up on your next build.

1. Install full Xcode with iOS support. On macOS 15.6.1 use Xcode 26.3 from [Apple Developer Downloads](https://developer.apple.com/download/all/?q=Xcode%2026.3). Open Xcode once and finish installing its components.
2. In Xcode Settings, add your Apple Account under Accounts. Connect and unlock your iPhone and trust your Mac when prompted.
3. Open River.xcodeproj. Select the River target, then Signing & Capabilities. Keep automatic signing enabled and choose your Personal Team. If Apple says the bundle identifier is taken, change its suffix.
4. Select your iPhone as the destination and press Command+R. If prompted, enable Developer Mode under Settings → Privacy & Security on the iPhone, restart and confirm. Follow any developer trust prompts for your own account.
5. Open River, start a new hand, record a fold, then close and reopen it in airplane mode. Confirm the table persists and try a card photo. The app starts with its own saved game, separate from Safari.

Free personal signing lasts seven days. Run again from Xcode with the same account and identifier to renew. Avoid deleting the app if you want to keep local data.
