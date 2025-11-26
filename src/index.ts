import { makeTownsBot } from '@towns-protocol/bot'
import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { serveStatic } from 'hono/bun'
import { cors } from 'hono/cors'
import commands from './commands'
import { readContract, getBalance } from 'viem/actions'
import { formatEther, formatUnits, parseEther, zeroAddress } from 'viem'
import type { Address } from 'viem'

const bot = await makeTownsBot(process.env.APP_PRIVATE_DATA!, process.env.JWT_SECRET!, {
    commands,
})

// Store the base URL for the miniapp (set via environment variable)
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000'

// Persistent storage for tips
interface TipEvent {
    id: string
    timestamp: Date
    senderAddress: string
    receiverAddress: string
    amount: string
    currency: string
    channelId: string
    spaceId: string
}

const TIP_STORAGE_FILE = './tip-history.json'

// Load tips from file
function loadTips(): TipEvent[] {
    try {
        const fs = require('fs')
        if (fs.existsSync(TIP_STORAGE_FILE)) {
            const data = fs.readFileSync(TIP_STORAGE_FILE, 'utf-8')
            const parsed = JSON.parse(data)
            // Convert timestamp strings back to Date objects
            return parsed.map((tip: any) => ({
                ...tip,
                timestamp: new Date(tip.timestamp)
            }))
        }
    } catch (error) {
        console.log('No existing tip history found, starting fresh')
    }
    return []
}

// Save tips to file
async function saveTips(tips: TipEvent[]) {
    try {
        const fs = require('fs')
        fs.writeFileSync(TIP_STORAGE_FILE, JSON.stringify(tips, null, 2))
    } catch (error) {
        console.error('Failed to save tips:', error)
    }
}

const tipHistory: TipEvent[] = loadTips()
console.log(`📦 Loaded ${tipHistory.length} tips from storage`)

// ERC20 ABI for balance checking
const erc20Abi = [
    {
        inputs: [{ name: 'account', type: 'address' }],
        name: 'balanceOf',
        outputs: [{ name: '', type: 'uint256' }],
        stateMutability: 'view',
        type: 'function',
    },
    {
        inputs: [],
        name: 'decimals',
        outputs: [{ name: '', type: 'uint8' }],
        stateMutability: 'view',
        type: 'function',
    },
    {
        inputs: [],
        name: 'symbol',
        outputs: [{ name: '', type: 'string' }],
        stateMutability: 'view',
        type: 'function',
    },
] as const

// Common token addresses on Base
const BASE_TOKENS = {
    USDC: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' as Address,
    USDT: '0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2' as Address,
}

bot.onSlashCommand('help', async (handler, { channelId }) => {
    await handler.sendMessage(
        channelId,
        '**Available Commands:**\n\n' +
            '• `/help` - Show this help message\n' +
            '• `/time` - Get the current time\n' +
            '• `/showcase` - Open the SDK Showcase miniapp\n\n' +
            '**Message Triggers:**\n\n' +
            "• Mention me - I'll respond\n" +
            "• React with 👋 - I'll wave back\n" +
            '• Say "hello" - I\'ll greet you back\n' +
            '• Say "ping" - I\'ll show latency\n' +
            '• Say "react" - I\'ll add a reaction\n',
    )
})

bot.onSlashCommand('time', async (handler, { channelId }) => {
    const currentTime = new Date().toLocaleString()
    await handler.sendMessage(channelId, `Current time: ${currentTime} ⏰`)
})

bot.onSlashCommand('showcase', async (handler, { channelId, userId }) => {
    const miniappUrl = `${BASE_URL}/showcase.html?v=${Date.now()}`
    
    await handler.sendMessage(
        channelId,
        `🎯 **SDK Showcase**\n\nExplore all the context and features available in the Towns SDK!`,
        {
            attachments: [
                {
                    type: 'miniapp',
                    url: miniappUrl,
                },
            ],
        },
    )
})

bot.onMessage(async (handler, { message, channelId, eventId, createdAt }) => {
    if (message.includes('hello')) {
        await handler.sendMessage(channelId, 'Hello there! 👋')
        return
    }
    if (message.includes('ping')) {
        const now = new Date()
        await handler.sendMessage(channelId, `Pong! 🏓 ${now.getTime() - createdAt.getTime()}ms`)
        return
    }
    if (message.includes('react')) {
        await handler.sendReaction(channelId, eventId, '👍')
        return
    }
})

bot.onReaction(async (handler, { reaction, channelId }) => {
    if (reaction === '👋') {
        await handler.sendMessage(channelId, 'I saw your wave! 👋')
    }
})

// Handle tip events
bot.onTip(async (handler, event) => {
    const { channelId, senderAddress, receiverAddress, amount, currency, eventId, spaceId, createdAt } = event
    
    console.log('💸 Tip Event Received:', {
        eventId,
        senderAddress,
        receiverAddress,
        amount: amount.toString(),
        currency,
        channelId,
        spaceId,
        messageId: event.messageId
    })
    
    const amountInEth = formatEther(amount)
    const currencySymbol = currency === zeroAddress ? 'ETH' : 'tokens'
    
    // Store tip in history
    const tipData = {
        id: eventId,
        timestamp: createdAt,
        senderAddress,
        receiverAddress,
        amount: amountInEth,
        currency: currencySymbol,
        channelId,
        spaceId,
    }
    
    tipHistory.push(tipData)
    console.log('✅ Tip stored! Total tips:', tipHistory.length)
    console.log('Stored tip:', tipData)
    
    // Keep only last 100 tips to prevent memory issues
    if (tipHistory.length > 100) {
        tipHistory.shift()
    }
    
    // Save to file for persistence
    await saveTips(tipHistory)
    
    await handler.sendMessage(
        channelId,
        `💸 **Tip Detected!**\n\n` +
            `From: \`${senderAddress.slice(0, 6)}...${senderAddress.slice(-4)}\`\n` +
            `To: \`${receiverAddress.slice(0, 6)}...${receiverAddress.slice(-4)}\`\n` +
            `Amount: ${amountInEth} ${currencySymbol}\n\n` +
            `🎉 Tip recorded! Check the miniapp to see your tip history.`,
    )
})

const { jwtMiddleware, handler } = bot.start()

const app = new Hono()

// Enable CORS for API endpoints
app.use('/api/*', cors())

// Logger middleware
app.use(logger())

// Serve static files from public directory
app.use('/*', serveStatic({ root: './public' }))

// Bot webhook
app.post('/webhook', jwtMiddleware, handler)

// Bot metadata
app.get('/.well-known/agent-metadata.json', async (c) => {
    return c.json(await bot.getIdentityMetadata())
})

// API: Get token balances
app.post('/api/balances', async (c) => {
    try {
        const { address } = await c.req.json()
        
        if (!address) {
            return c.json({ error: 'Address required' }, 400)
        }

        const balances = []

        // Get ETH balance
        try {
            const ethBalance = await getBalance(bot.viem, {
                address: address as Address,
            })
            balances.push({
                symbol: 'ETH',
                balance: ethBalance.toString(),
                formatted: Number(formatEther(ethBalance)).toFixed(4),
            })
        } catch (error) {
            console.error('Failed to get ETH balance:', error)
        }

        // Get USDC balance
        try {
            const usdcBalance = await readContract(bot.viem, {
                address: BASE_TOKENS.USDC,
                abi: erc20Abi,
                functionName: 'balanceOf',
                args: [address as Address],
            })
            balances.push({
                symbol: 'USDC',
                balance: usdcBalance.toString(),
                formatted: Number(formatUnits(usdcBalance, 6)).toFixed(2),
            })
        } catch (error) {
            console.error('Failed to get USDC balance:', error)
        }

        // Get USDT balance
        try {
            const usdtBalance = await readContract(bot.viem, {
                address: BASE_TOKENS.USDT,
                abi: erc20Abi,
                functionName: 'balanceOf',
                args: [address as Address],
            })
            balances.push({
                symbol: 'USDT',
                balance: usdtBalance.toString(),
                formatted: Number(formatUnits(usdtBalance, 6)).toFixed(2),
            })
        } catch (error) {
            console.error('Failed to get USDT balance:', error)
        }

        return c.json({ balances })
    } catch (error) {
        console.error('Failed to get balances:', error)
        return c.json({ error: 'Failed to get balances' }, 500)
    }
})

// API: Get transaction history (using public block explorer API)
app.post('/api/history', async (c) => {
    try {
        const { address } = await c.req.json()
        
        console.log('📜 Transaction history request for:', address)
        
        if (!address) {
            return c.json({ error: 'Address required' }, 400)
        }

        // Check if API key is set
        const basescanApiKey = process.env.BASESCAN_API_KEY
        const hasValidKey = basescanApiKey && basescanApiKey !== 'YourApiKeyToken'
        
        if (!hasValidKey) {
            console.warn('⚠️ BASESCAN_API_KEY not configured')
            return c.json({ 
                transactions: [],
                needsApiKey: true,
                note: 'Transaction history requires a BaseScan API key. Get one free at https://basescan.org/apis',
            })
        }

        // For this demo, we'll use BaseScan API
        // In production, you'd want to use a proper indexer or caching service
        const basescanUrl = `https://api.basescan.org/api?module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&page=1&offset=10&sort=desc&apikey=${basescanApiKey}`

        console.log('🔍 Fetching from BaseScan...')
        const response = await fetch(basescanUrl)
        const data = await response.json()

        console.log('BaseScan response status:', data.status, 'message:', data.message)

        if (data.status !== '1') {
            console.warn('BaseScan returned no data:', data.message)
            return c.json({ 
                transactions: [],
                message: data.message || 'No transactions found',
            })
        }

        const transactions = data.result.slice(0, 10).map((tx: any) => ({
            hash: tx.hash,
            from: tx.from,
            to: tx.to,
            value: formatEther(BigInt(tx.value || '0')),
            symbol: 'ETH',
            timestamp: parseInt(tx.timeStamp),
            type: tx.from.toLowerCase() === address.toLowerCase() ? 'Sent' : 'Received',
        }))

        console.log(`✅ Returning ${transactions.length} transactions`)
        return c.json({ transactions })
    } catch (error) {
        console.error('Failed to get transaction history:', error)
        return c.json({ 
            transactions: [],
            error: 'Failed to fetch transaction history',
            note: 'Transaction history requires BaseScan API key. Set BASESCAN_API_KEY environment variable.',
        })
    }
})

// API: Get bot info
app.get('/api/bot-info', async (c) => {
    try {
        // Get bot treasury balance
        const balance = await getBalance(bot.viem, {
            address: bot.appAddress,
        })
        
        return c.json({
            treasury: bot.appAddress,
            gasWallet: bot.botId,
            balance: formatEther(balance),
            balanceWei: balance.toString(),
        })
    } catch (error) {
        console.error('Failed to get bot info:', error)
        return c.json({ error: 'Failed to get bot info' }, 500)
    }
})

// API: Notify donation (when user sends ETH to bot)
app.post('/api/notify-donation', async (c) => {
    try {
        const { channelId, from, txHash, amount } = await c.req.json()
        
        if (!channelId) {
            return c.json({ error: 'channelId required' }, 400)
        }

        // Send thank you message
        await bot.sendMessage(
            channelId,
            `🎉 **Donation Received!**\n\n` +
                `Thank you for your generosity!\n\n` +
                `From: \`${from?.slice(0, 6)}...${from?.slice(-4) || ''}\`\n` +
                `Amount: **${amount} ETH**\n` +
                `Tx: \`${txHash?.slice(0, 10)}...${txHash?.slice(-8) || ''}\`\n\n` +
                `Your donation helps keep this bot running! 💖`,
        )
        
        return c.json({ success: true })
    } catch (error) {
        console.error('Failed to notify donation:', error)
        return c.json({ error: 'Failed to notify donation' }, 500)
    }
})

// API: Send message to channel
app.post('/api/send-message', async (c) => {
    try {
        const { channelId, message } = await c.req.json()
        
        if (!channelId || !message) {
            return c.json({ error: 'channelId and message required' }, 400)
        }

        await bot.sendMessage(channelId, message)
        
        return c.json({ success: true })
    } catch (error) {
        console.error('Failed to send message:', error)
        return c.json({ error: 'Failed to send message' }, 500)
    }
})

// API: Get NFTs for a wallet address
app.post('/api/nfts', async (c) => {
    try {
        const { address } = await c.req.json()
        
        console.log('🖼️ NFT request for address:', address)
        
        if (!address) {
            return c.json({ error: 'Address required' }, 400)
        }

        // Try Alchemy first (free and reliable), fallback to OpenSea
        const alchemyApiKey = process.env.ALCHEMY_API_KEY
        const openseaApiKey = process.env.OPENSEA_API_KEY
        
        if (!alchemyApiKey && !openseaApiKey) {
            console.warn('⚠️ No NFT API key configured')
            return c.json({ 
                nfts: [],
                needsApiKey: true,
                message: 'NFT viewing requires an API key. Get a free Alchemy key at https://www.alchemy.com',
            })
        }

        // Use Alchemy if available (more reliable)
        let response
        if (alchemyApiKey) {
            const alchemyUrl = `https://base-mainnet.g.alchemy.com/nft/v3/${alchemyApiKey}/getNFTsForOwner?owner=${address}&withMetadata=true&pageSize=100`
            console.log('🔍 Fetching from Alchemy...')
            response = await fetch(alchemyUrl)
        } else {
            // Fallback to OpenSea
            const cleanAddress = address.toLowerCase().trim()
            const openseaUrl = `https://api.opensea.io/api/v2/chain/base/account/${cleanAddress}/nfts?limit=50`
            console.log('🔍 Fetching from OpenSea...')
            response = await fetch(openseaUrl, {
                headers: {
                    'X-API-KEY': openseaApiKey!,
                    'Accept': 'application/json',
                }
            })
        }
        
        if (!response.ok) {
            const errorText = await response.text()
            console.error('NFT API error:', response.status, response.statusText, errorText)
            throw new Error(`API returned ${response.status}: ${response.statusText}`)
        }
        
        const data = await response.json()
        
        // Parse response based on which API we used
        let nfts: any[] = []
        
        if (alchemyApiKey && data.ownedNfts) {
            // Alchemy format
            console.log(`Found ${data.ownedNfts.length} NFTs from Alchemy`)
            nfts = data.ownedNfts.map((nft: any) => {
                const metadata = nft.metadata || nft.raw?.metadata || {}
                const contract = nft.contract?.address || ''
                const tokenId = nft.tokenId || nft.id?.tokenId || ''
                
                let imageUrl = metadata.image || metadata.image_url || metadata.imageUrl
                
                // Handle IPFS URLs
                if (imageUrl && imageUrl.startsWith('ipfs://')) {
                    imageUrl = imageUrl.replace('ipfs://', 'https://ipfs.io/ipfs/')
                }
                
                return {
                    name: metadata.name || nft.title || `Token #${tokenId}`,
                    collection: nft.contract?.name || nft.contract?.symbol || 'Unknown',
                    tokenId: tokenId,
                    contract: contract,
                    image: imageUrl,
                    description: metadata.description || '',
                }
            })
        } else if (data.nfts) {
            // OpenSea format
            console.log(`Found ${data.nfts.length} NFTs from OpenSea`)
            nfts = data.nfts.map((nft: any) => {
                const contract = nft.contract || ''
                const tokenId = nft.identifier || ''
                
                let imageUrl = nft.image_url || nft.display_image_url || nft.metadata_url
                
                if (imageUrl && imageUrl.startsWith('ipfs://')) {
                    imageUrl = imageUrl.replace('ipfs://', 'https://ipfs.io/ipfs/')
                }
                
                return {
                    name: nft.name || nft.metadata?.name || `Token #${tokenId}`,
                    collection: nft.collection || nft.contract_name || 'Unknown',
                    tokenId: tokenId,
                    contract: contract,
                    image: imageUrl,
                    description: nft.description || nft.metadata?.description || '',
                }
            })
        }

        console.log(`✅ Returning ${nfts.length} NFTs`)
        return c.json({ nfts, total: nfts.length })
        
    } catch (error) {
        console.error('Failed to get NFTs:', error)
        return c.json({ 
            nfts: [],
            error: 'Failed to fetch NFTs',
            message: error instanceof Error ? error.message : 'Unknown error',
        }, 500)
    }
})

// API: Get tip history (show all tips in channel)
app.post('/api/tips', async (c) => {
    try {
        const { userId, channelId, spaceId } = await c.req.json()
        
        console.log('📊 Tip History Request:', { userId, channelId, spaceId })
        console.log('📦 Total tips in storage:', tipHistory.length)
        
        // Filter tips by channel/space (show ALL tips in the channel, not just user's)
        let filteredTips = tipHistory
        
        // Filter by channel if provided (primary filter)
        if (channelId) {
            filteredTips = filteredTips.filter(tip => tip.channelId === channelId)
            console.log('✓ Channel filter applied:', filteredTips.length, 'tips')
        }
        // Or filter by space if no channel specified
        else if (spaceId) {
            filteredTips = filteredTips.filter(tip => tip.spaceId === spaceId)
            console.log('✓ Space filter applied:', filteredTips.length, 'tips')
        }
        
        // Sort by most recent first
        const sortedTips = filteredTips
            .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
            .slice(0, 50) // Return last 50 tips in channel
            .map(tip => ({
                ...tip,
                timestamp: tip.timestamp.toISOString(),
            }))
        
        console.log('✅ Returning tips:', sortedTips.length)
        
        return c.json({ 
            tips: sortedTips,
            total: filteredTips.length,
        })
    } catch (error) {
        console.error('Failed to get tips:', error)
        return c.json({ error: 'Failed to get tips' }, 500)
    }
})

console.log('🚀 Towns SDK Showcase Bot is running!')
console.log(`📱 Miniapp URL: ${BASE_URL}/showcase.html`)
console.log(`🤖 Bot Treasury: ${bot.appAddress}`)
console.log(`⛽ Gas Wallet: ${bot.botId}`)
console.log('\n💡 Make sure to fund the bot treasury for tips to work!')
console.log('💡 Set BASE_URL environment variable to your public URL')
console.log('💡 Set BASESCAN_API_KEY for transaction history (optional)\n')

export default app
