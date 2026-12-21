# River Mobile

Open River.code-workspace in VS Code. Press Cmd+Shift+B to start the local server with Python 3. Open the phone URL printed in the terminal in Safari on the same trusted Wi-Fi. Use Share and Add to Home Screen for a shortcut. Keep the Mac awake and the server running. Stop it with Ctrl+C in the terminal.

The server shares the game files with devices on your network over HTTP. Use a trusted network only. No ChatGPT account, internet service or package installation is required. Each browser and address saves a separate game. Use one address consistently. Camera scanning can use a photo when live video is unavailable.

Settings lets you choose 2–9 seats, balances, names, antes and chip values. Settle outstanding bets before resizing. Quick mode tracks odds only. Full mode collects one blue chip per player by default.

Edit dist directly. The app uses app.js for the interface, positions.js for seats and contributions, and odds.js for the simulation worker. Run node test.cjs with Node.js to check table logic. This standalone copy does not automatically update the hosted version.

## River coach

Record each check, bet, raise and fold in Full mode. Recommendations assume it is your turn. The coach compares estimated showdown equity with the price of a call assuming no later bets. A second estimate filters deals to those where one opponent improves on the current board's hand category. This illustrative scenario does not infer a player's actual cards or bluff frequency. Bet sizes and action thresholds are local rules, not a solved strategy. Side pots require manual review.

Draw percentages count possible board cards. Threat percentages use only simulated losses as their denominator. Neither is a probability of winning. Quick mode has no bet amounts and gives conditional guidance only.
