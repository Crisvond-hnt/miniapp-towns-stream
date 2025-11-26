# Towns SDK Showcase Bot 🎯

A comprehensive, production-ready Towns Protocol bot with an interactive miniapp that demonstrates all available SDK features, Web3 integrations, and best practices for building Towns bots.

![Towns Protocol](https://img.shields.io/badge/Towns-Protocol-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue)
![Bun](https://img.shields.io/badge/Bun-Runtime-black)
![License](https://img.shields.io/badge/license-MIT-green)

## 🌟 Features

### 🤖 Bot Commands
- `/help` - Show all available commands
- `/time` - Display current server time
- `/showcase` - Launch the interactive SDK showcase miniapp

### 🎮 Interactive Miniapp Features

#### 📊 User Context & Profile
- Display user information (username, FID, wallet addresses)
- Show all linked wallets (Smart Accounts & EOAs)
- Space and channel context
- Complete SDK context viewer

#### 💸 Tipping System
- **Request Tip**: Bot posts a message you can tip
- **Tip History**: View all tips in the current channel
- Real-time tip detection and storage
- Persistent tip storage (survives bot restarts)

#### 🖼️ NFT Gallery
- View NFTs from any linked wallet
- Wallet dropdown selector
- Beautiful grid layout with images
- Direct OpenSea links for each NFT
- Supports both Alchemy and OpenSea APIs

#### ⛓️ Web3 Actions
- **Send ETH to Bot**: Direct wallet transaction from miniapp
- **Check Bot Balance**: View bot treasury balance
- Real-time on-chain interactions via SDK wallet provider

#### 📜 Blockchain Features
- **Token Balances**: View ETH, USDC, USDT balances
- **Transaction History**: On-chain transaction explorer (via BaseScan)

#### 🎨 SDK Features
- Send messages to channel
- Compose posts
- View SDK capabilities
- Raw context inspector for developers

## 🚀 Quick Start

### Prerequisites

- [Bun](https://bun.sh) runtime installed
- A Towns Protocol bot account
- [ngrok](https://ngrok.com) for local development (or a public server)

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/towns-sdk-showcase.git
cd towns-sdk-showcase
```

### 2. Install Dependencies

```bash
bun install
```

### 3. Get Your Bot Credentials

#### From Towns Developer Portal:

1. Go to [Towns Developer Portal](https://www.towns.com)
2. Navigate to **Developer Settings** or **Bot Management**
3. Create a new bot or select an existing one
4. Copy your credentials:
   - `APP_PRIVATE_DATA` - Your bot's private data (long encrypted string)
   - `JWT_SECRET` - JWT secret for webhook authentication

### 4. Get API Keys (Optional but Recommended)

#### OpenSea API (for NFT viewing):
1. Go to [OpenSea API Keys](https://docs.opensea.io/reference/api-keys)
2. Sign up and create an API key
3. Copy your API key

**OR**

#### Alchemy API (alternative for NFT viewing, recommended):
1. Go to [Alchemy](https://www.alchemy.com)
2. Sign up and create a new app
3. Select **"Base"** as the network
4. Copy your API key

#### BaseScan API (for transaction history):
1. Go to [BaseScan](https://basescan.org/apis)
2. Sign up and create an API key (free tier available)
3. Copy your API key

### 5. Configure Environment Variables

Copy the template and configure your credentials:

```bash
cp env.template .env
```

Then edit `.env` with your credentials:

```env
# ===================================
# REQUIRED - Bot Credentials
# ===================================
# Get these from Towns Developer Portal
APP_PRIVATE_DATA=towns-bot-YOUR_ENCRYPTED_BOT_DATA_HERE
JWT_SECRET=your_jwt_secret_here

# ===================================
# REQUIRED - Server Configuration
# ===================================
# Port for the bot server
PORT=5123

# Public URL for your bot (use ngrok for local dev)
# This is where Towns will send webhooks and where the miniapp is hosted
BASE_URL=https://your-domain.com

# ===================================
# OPTIONAL - API Keys for Features
# ===================================
# For NFT viewing (choose one or both)
ALCHEMY_API_KEY=your_alchemy_api_key_here
OPENSEA_API_KEY=your_opensea_api_key_here

# For blockchain transaction history
BASESCAN_API_KEY=your_basescan_api_key_here
```

### 6. Set Up Local Development with ngrok

For local development, you need a public URL for the bot webhook and miniapp:

```bash
# In a separate terminal, start ngrok
ngrok http 5123

# Copy the HTTPS URL (e.g., https://abc123.ngrok.io)
# Add it to your .env file as BASE_URL
```

Your `.env` should now have:
```env
BASE_URL=https://abc123.ngrok.io
```

### 7. Start the Bot

```bash
# Development mode (with auto-reload)
bun run dev

# Production mode
bun run start
```

You should see:
```
📦 Loaded X tips from storage
🚀 Towns SDK Showcase Bot is running!
📱 Miniapp URL: https://your-url/showcase.html
🤖 Bot Treasury: 0x...
⛽ Gas Wallet: 0x...
```

### 8. Register the Bot in Towns

1. Open your Towns app
2. Go to your space settings
3. Navigate to **Bots** or **Integrations**
4. Add a new bot with:
   - **Webhook URL**: `https://your-url/webhook`
   - **APP_PRIVATE_DATA**: (from your .env)
   - **JWT_SECRET**: (from your .env)

### 9. Test the Bot

In any Towns channel where the bot is present:

```
/help
```

Then try:
```
/showcase
```

The interactive miniapp should open! 🎉

## 📖 Usage Guide

### Bot Commands

| Command | Description |
|---------|-------------|
| `/help` | Show all available commands |
| `/time` | Display current server time |
| `/showcase` | Launch the SDK showcase miniapp |

### Message Triggers

The bot also responds to:
- **"hello"** → Greets you back
- **"ping"** → Shows latency
- **"react"** → Adds a reaction
- **👋 reaction** → Waves back

### Miniapp Features

#### 1. View Your Profile
- See your username, FID, and wallet addresses
- View all linked wallets (Smart Accounts & EOAs)
- Check space and channel context

#### 2. Tipping
- Click **"Request Tip"** → Bot posts a message
- Tip that message using Towns native tipping
- Click **"Tip History"** → See all tips in the channel

#### 3. NFT Gallery
- Select a wallet from the dropdown
- Click **"Load NFTs"**
- Browse your NFT collection
- Click any NFT to view on OpenSea

#### 4. Web3 Actions
- **Send 0.001 ETH to Bot**: Test wallet transactions
- **Check Bot Balance**: View bot treasury

#### 5. Balances & History
- View token balances (ETH, USDC, USDT)
- Load transaction history (requires BaseScan API)

## 🏗️ Project Structure

```
towns-sdk-showcase/
├── src/
│   ├── index.ts           # Main bot server & API endpoints
│   └── commands.ts        # Slash command definitions
├── public/
│   └── showcase.html      # Interactive miniapp (single file)
├── .env                   # Environment configuration (create this)
├── package.json           # Dependencies
├── tsconfig.json          # TypeScript config
├── SETUP.md              # Detailed setup guide
├── AGENTS.md             # Bot development guide
├── miniapp.md            # Miniapp SDK reference
└── README.md             # This file
```

## 🔧 Configuration

### Environment Variables Reference

| Variable | Required | Description | Where to Get |
|----------|----------|-------------|--------------|
| `APP_PRIVATE_DATA` | ✅ Yes | Bot credentials | Towns Developer Portal |
| `JWT_SECRET` | ✅ Yes | Webhook authentication | Towns Developer Portal |
| `PORT` | ✅ Yes | Server port | Any port (default: 5123) |
| `BASE_URL` | ✅ Yes | Public bot URL | Your domain or ngrok |
| `ALCHEMY_API_KEY` | ⭐ Optional | NFT viewing | alchemy.com |
| `OPENSEA_API_KEY` | ⭐ Optional | NFT viewing (alternative) | opensea.io/api |
| `BASESCAN_API_KEY` | ⭐ Optional | Transaction history | basescan.org/apis |

### Bot Wallet Addresses

The bot has two addresses:
- **Gas Wallet** (`bot.botId`): Signs transactions (EOA)
- **Bot Treasury** (`bot.appAddress`): Executes transactions (Smart Account)

**Important**: Fund the **Bot Treasury** with ETH on Base for tip and transaction features to work.

## 🎨 Customization

### Adding New Commands

Edit `src/commands.ts`:

```typescript
export const commands = [
  { name: 'help', description: 'Show help message' },
  { name: 'time', description: 'Show current time' },
  { name: 'showcase', description: 'Open SDK showcase' },
  { name: 'yourcommand', description: 'Your description' }, // Add here
] as const
```

Then add the handler in `src/index.ts`:

```typescript
bot.onSlashCommand('yourcommand', async (handler, { channelId }) => {
  await handler.sendMessage(channelId, 'Your response!')
})
```

### Customizing the Miniapp

The miniapp is a single HTML file at `public/showcase.html`. You can:
- Modify the UI/CSS
- Add new features
- Call new API endpoints
- Integrate additional Web3 features

### Adding API Endpoints

Add new endpoints in `src/index.ts`:

```typescript
app.post('/api/your-endpoint', async (c) => {
  // Your logic here
  return c.json({ result: 'data' })
})
```

## 📚 Documentation

- **[SETUP.md](SETUP.md)** - Detailed setup instructions
- **[AGENTS.md](AGENTS.md)** - Complete bot development guide
- **[miniapp.md](miniapp.md)** - Miniapp SDK reference & best practices

## 🐛 Troubleshooting

### Bot Not Receiving Events

**Check:**
- ✅ BASE_URL is set correctly
- ✅ Using HTTPS (not HTTP) for public URL
- ✅ Webhook URL is `{BASE_URL}/webhook`
- ✅ Bot is running on the correct port
- ✅ ngrok is running (for local dev)

### Miniapp Not Loading

**Check:**
- ✅ BASE_URL includes the full URL
- ✅ `/showcase.html` is accessible at `{BASE_URL}/showcase.html`
- ✅ Try opening the URL directly in a browser
- ✅ Check browser console (F12) for errors

### NFTs Not Loading

**Check:**
- ✅ ALCHEMY_API_KEY or OPENSEA_API_KEY is set in .env
- ✅ Bot was restarted after adding API key
- ✅ API key is valid and active
- ✅ Selected wallet has NFTs on Base chain

### Tips Not Working

**Check:**
- ✅ Bot is receiving tip events (check logs)
- ✅ `tip-history.json` file is being created
- ✅ Bot has write permissions in project directory

## 🚢 Production Deployment

For production deployment:

### Hosting Options

1. **Railway** (recommended)
   ```bash
   railway up
   ```

2. **Fly.io**
   ```bash
   fly deploy
   ```

3. **Render**
   - Connect your GitHub repo
   - Set environment variables
   - Deploy

### Environment Configuration

1. Set all required environment variables
2. Use your production domain as BASE_URL
3. Make sure the webhook endpoint is publicly accessible
4. Fund the bot treasury with ETH on Base

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details

## 🙏 Acknowledgments

Built with:
- [Towns Protocol](https://www.towns.com) - Decentralized communication platform
- [Bun](https://bun.sh) - Fast JavaScript runtime
- [Hono](https://hono.dev) - Lightweight web framework
- [Viem](https://viem.sh) - TypeScript Ethereum library

## 📞 Support

- **Towns Documentation**: [docs.towns.com](https://docs.towns.com)
- **Issues**: [GitHub Issues](https://github.com/yourusername/towns-sdk-showcase/issues)
- **Towns Discord**: Join the Towns community for support

## 🎯 What's Next?

Extend this bot with:
- 🎮 On-chain games
- 🛒 NFT marketplace integration
- 💱 Token swapping
- 📊 Analytics dashboard
- 🎨 Custom NFT minting
- 🤖 AI integrations

The possibilities are endless! This showcase demonstrates the foundation - now build something amazing! 🚀

---

**Made with ❤️ for the Towns community**
