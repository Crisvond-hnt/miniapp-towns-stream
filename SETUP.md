# Towns SDK Showcase - Setup Guide

This is a comprehensive showcase miniapp that demonstrates all available context and features in the Towns Protocol SDK.

## Features

✨ **User Context Display**
- User profile with avatar
- All linked wallets (Smart Accounts and EOAs)
- Space and channel information
- Message context

💰 **Web3 Features**
- Token balances (ETH, USDC, USDT on Base)
- Transaction history via BaseScan
- Real-time tip notifications

🎮 **Interactive Actions**
- Send messages to channel
- Send tips to users
- Compose posts
- Close miniapp

🔍 **Developer Tools**
- Full raw SDK context view
- SDK capabilities display
- Supported chains listing

## Quick Start

### 1. Install Dependencies

```bash
bun install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root:

```env
# Required: Bot credentials
APP_PRIVATE_DATA=your_bot_private_data_here
JWT_SECRET=your_jwt_secret_here

# Required: Public URL for miniapp (use ngrok for local dev)
BASE_URL=https://your-domain.com

# Optional: BaseScan API key for transaction history
BASESCAN_API_KEY=your_basescan_api_key_here

# Optional: OpenSea API key for NFT viewing
OPENSEA_API_KEY=your_opensea_api_key_here

# Optional: Server port (defaults to 3000)
PORT=3000
```

### 3. Fund the Bot Treasury

The bot has two addresses:
- **Gas Wallet** (`bot.botId`): Signs transactions (EOA)
- **Bot Treasury** (`bot.appAddress`): Executes and pays for transactions (Smart Account)

For tip functionality to work, you need to fund the **Bot Treasury** with ETH on Base:

```bash
# Start the bot to see the addresses
bun run dev

# Look for output like:
# 🤖 Bot Treasury: 0x...  ← Fund this address with ETH
# ⛽ Gas Wallet: 0x...
```

Send some Base ETH to the Bot Treasury address for tips to work.

### 4. Start the Bot

```bash
# Development mode (with auto-reload)
bun run dev

# Production mode
bun run start
```

### 5. Deploy to Production

For production, you'll need a publicly accessible URL:

#### Option A: Use a hosting service (recommended)
- Deploy to Railway, Fly.io, Vercel, etc.
- Set the `BASE_URL` environment variable to your deployment URL
- Make sure the bot webhook is accessible at `https://your-domain.com/webhook`

#### Option B: Use ngrok for testing
```bash
# In a separate terminal
ngrok http 3000

# Copy the HTTPS URL (e.g., https://abc123.ngrok.io)
# Set it as BASE_URL in your .env
BASE_URL=https://abc123.ngrok.io bun run dev
```

### 6. Register the Bot in Towns

1. Go to your Towns space
2. Add the bot using your bot credentials
3. The bot webhook should be: `https://your-domain.com/webhook`

### 7. Use the Showcase

In any Towns channel where the bot is present:

```
/showcase
```

This will open the SDK Showcase miniapp!

## Available Commands

- `/help` - Show available commands
- `/time` - Display current server time
- `/showcase` - Open the SDK Showcase miniapp

## API Endpoints

The bot exposes several API endpoints for the miniapp:

### POST `/api/balances`
Get token balances for an address.

**Request:**
```json
{
  "userId": "0x...",
  "address": "0x..."
}
```

**Response:**
```json
{
  "balances": [
    {
      "symbol": "ETH",
      "balance": "1000000000000000000",
      "formatted": "1.0000"
    }
  ]
}
```

### POST `/api/history`
Get transaction history for an address (requires BASESCAN_API_KEY).

**Request:**
```json
{
  "userId": "0x...",
  "address": "0x..."
}
```

**Response:**
```json
{
  "transactions": [
    {
      "hash": "0x...",
      "from": "0x...",
      "to": "0x...",
      "value": "0.1",
      "symbol": "ETH",
      "timestamp": 1234567890,
      "type": "Sent"
    }
  ]
}
```

### POST `/api/send-message`
Send a message to a channel.

**Request:**
```json
{
  "channelId": "...",
  "message": "Hello from miniapp!"
}
```

### POST `/api/send-tip`
Send a tip to a user (requires funded bot treasury).

**Request:**
```json
{
  "toUserId": "0x...",
  "channelId": "...",
  "messageId": "...",
  "amount": "1000000000000000"
}
```

## Architecture

### Bot Backend (`src/index.ts`)
- Hono web server
- Towns Protocol bot with event handlers
- API endpoints for miniapp interactions
- Static file serving for the miniapp

### Miniapp Frontend (`public/showcase.html`)
- Single-page HTML application
- Farcaster Miniapp SDK integration
- Production-ready SDK initialization pattern
- Beautiful, responsive UI

### SDK Integration Pattern

The miniapp uses a battle-tested SDK initialization pattern:

```javascript
// 1. Skip unreliable isInMiniApp() check
// 2. Call sdk.actions.ready() with timeout
// 3. Get sdk.context with extended timeout
// 4. Validate context contains Towns user data
// 5. Display all context information

// This pattern is documented in miniapp.md lines 118-808
```

## Troubleshooting

### "Failed to load user context"
- Make sure you're opening the miniapp from within Towns (not a regular browser)
- Check browser console for detailed error logs
- Try refreshing the miniapp

### "Failed to send tip"
- Ensure the bot treasury (`bot.appAddress`) is funded with ETH on Base
- Check the bot logs for detailed error messages
- Verify the recipient userId is valid

### Transaction history shows "requires BaseScan API key"
- Get a free API key from https://basescan.org/apis
- Add it to your `.env` file as `BASESCAN_API_KEY`
- Restart the bot

### Miniapp doesn't open
- Verify `BASE_URL` is set correctly in your environment
- Make sure the URL is publicly accessible (use ngrok for local testing)
- Check that static files are being served correctly

## Development

### Project Structure

```
miniapp1/
├── src/
│   ├── index.ts        # Bot backend and API endpoints
│   └── commands.ts     # Slash command definitions
├── public/
│   └── showcase.html   # Miniapp frontend
├── AGENTS.md           # Bot development guide
├── miniapp.md          # Miniapp SDK documentation
├── SETUP.md            # This file
└── package.json        # Dependencies
```

### Testing Locally

1. Start the bot: `bun run dev`
2. In a separate terminal, start ngrok: `ngrok http 3000`
3. Update `BASE_URL` to your ngrok URL
4. Restart the bot
5. Open Towns and use `/showcase`

### Extending the Showcase

To add new features to the miniapp:

1. **Frontend**: Edit `public/showcase.html`
   - Add UI elements
   - Call SDK methods or API endpoints
   
2. **Backend**: Edit `src/index.ts`
   - Add new API endpoints
   - Add new bot event handlers
   - Use `bot.viem` for on-chain interactions

3. **Commands**: Edit `src/commands.ts`
   - Register new slash commands

## SDK Context Structure

When the miniapp loads, it receives this context:

```javascript
{
  // Farcaster user profile
  user: {
    fid: number,
    displayName: string,
    username: string,
    pfpUrl: string
  },
  
  // Towns-specific context (the important part!)
  towns: {
    user: {
      userId: string,              // Primary identifier
      address: string,             // Primary wallet
      linkedWallets: [{
        address: string,
        type: 'smartAccount' | 'eoa',
        primary: boolean
      }]
    },
    env: 'alpha' | 'omega',
    spaceId: string,
    spaceName: string,
    channelId: string,
    channelName: string,
    messageId?: string             // If launched from a message
  },
  
  // Client information
  client: {
    platformType: 'web' | 'mobile',
    added: boolean,
    safeAreaInsets: { top, bottom, left, right }
  },
  
  // Feature availability
  features: {
    haptics: boolean,
    cameraAndMicrophoneAccess: boolean
  }
}
```

## Resources

- **Towns Protocol Bot Docs**: See `AGENTS.md`
- **Miniapp SDK Docs**: See `miniapp.md`
- **Towns Protocol**: https://towns.com
- **Farcaster Miniapp SDK**: https://github.com/farcasterxyz/miniapp-sdk

## Support

For issues or questions:
1. Check the console logs in the browser (F12)
2. Check the bot server logs
3. Review the documentation in `AGENTS.md` and `miniapp.md`
4. Check that all environment variables are set correctly

## License

MIT

