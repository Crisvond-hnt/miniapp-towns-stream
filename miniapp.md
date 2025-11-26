# Miniapp SDK Reference

This document summarizes the host SDK that Harmony exposes to embedded miniapps.
It mirrors what the Farcaster miniapp SDK (`@farcaster/miniapp-sdk`) expects, plus
the Towns-specific context we inject. The sample miniapp in
`/Users/romanbehma/go/src/github.com/towns-protocol/miniapp-testapp/apps/miniapp/src/main.ts`
demonstrates typical usage of these APIs (reading `sdk.context`, calling
`sdk.actions.*`, invoking wallet hooks, etc.).

The values below become available in the iframe after it calls
`await sdk.isInMiniApp()` and `await sdk.actions.ready()`.

## Context

`sdk.context` resolves to an object that describes where the miniapp is running.

- `client`: platform info (web vs. mobile), whether the app was added, and safe
  area insets the host applies.
- `user`: Farcaster identity for the currently signed-in user (fid, username,
  display name, profile photo).
- `features`: booleans describing which optional hooks are enabled. Today
  Harmony reports `haptics: false` and `cameraAndMicrophoneAccess: false` on web.
- `towns`: Harmony-specific extension with:
  - `user`: the Towns userId and `linkedWallets`
    (array of `{ address, type (smart account or EOA), primary }`).
  - `env`, `spaceId`, `channelId`: the environment and surface the miniapp was
    launched from, plus friendly names (`spaceName`, `channelName`).
  - `messageId`: event/thread identifier when launched from a threaded context.

## Core SDK methods

- `sdk.getCapabilities()` → `string[]`: host-advertised hooks. Harmony currently
  reports `wallet.getEthereumProvider`, `actions.ready`, `actions.openUrl`,
  `actions.close`, `actions.composeCast`, and `back`.
- `sdk.getChains()` → `string[]`: CAIP-2 chain IDs Harmony supports. Derived
  from the logged-in user’s allowed chains.
- `sdk.isInMiniApp(timeoutMs?)`: resolves to `true` once the host bridge is
  active. The sample miniapp uses this to ensure it is running inside Towns.
- `sdk.back`: exposes `sdk.back.updateState` via `sdk.updateBackState()` in the
  host. Miniapps can signal they handle back presses and provide custom state.

## Actions (`sdk.actions.*`)

The `actions` namespace mirrors Farcaster’s contract. Harmony implements the
following (see `MiniappPanel.tsx` for details):

- `ready(options?)`: hides the host splash/loading state. Call once your UI is
  ready to render.
- `close()`: ask Harmony to close the panel. Used in the sample app’s “close”
  button.
- `openUrl(url)`: opens an external URL in a new tab/window.
- `composeCast({ text, embeds, close })`: pre-fills the Towns composer. The
  sample app uses `sdk.actions.composeCast` to inject text/embeds.
- `signIn({ nonce, notBefore, expirationTime })`: triggers Harmony’s wallet
  sign-in. Harmony signs a typed payload using the user’s Privy smart account
  and returns `{ signature, message, authMethod: 'custody' }`. Surface errors
  or `SignIn.RejectedByUser` on cancellation.
- `setPrimaryButton(options)`: configure the host CTA button. Harmony logs the
  request but doesn’t surface a UI yet.
- `viewCast`, `viewProfile`, `viewToken`, `sendToken`, `swapToken`,
  `openMiniApp`, `addMiniApp`, `requestCameraAndMicrophoneAccess`: currently not
  supported in the web client. Harmony throws an error so miniapps can handle
  the unsupported state gracefully.
- `signManifest`, `experimental.signManifest`: also not supported yet.

## Wallet hooks (`sdk.wallet.*`)

- `sdk.wallet.getEthereumProvider()`: resolves to an EIP-1193 provider proxied
  by the host. Harmony routes requests to the correct linked wallet based on
  the `from` address. Use this provider with viem/ethers/Web3.js to send RPCs.
- `sdk.wallet.ethProvider`: direct reference to the same provider (mainly for
  compatibility).
- `sdk.wallet.getSolanaProvider()`: not implemented in Harmony’s web host.

Remember to re-request the provider after chain/account changes (`switchChain`
or `loginWithWallet`) so you get a fresh signer with the right connection.

## Haptics (`sdk.haptics.*`)

- `impactOccurred(type)`, `notificationOccurred(type)`, `selectionChanged()`: in
  Harmony’s web client these simply log the request, but they map to the native
  vibration APIs on mobile.

## Events

The SDK emits several events via `sdk.on(...)` (e.g.
`sdk.on('primaryButtonClicked', handler)`). Harmony forwards the standard set
from the miniapp host, so you can listen for CTA clicks, miniapp additions, and
back navigation triggers.

## Quick reference (from the sample miniapp)

```ts
import { sdk } from '@farcaster/miniapp-sdk'

// Wait for the bridge
await sdk.actions.ready()
const context = await sdk.context

// Inspect capabilities and chains
const caps = await sdk.getCapabilities()
const chains = await sdk.getChains()

// Use wallet provider
const provider = await sdk.wallet.getEthereumProvider()
const chainId = await provider?.request({ method: 'eth_chainId' })

// Trigger host actions
await sdk.actions.composeCast({ text: 'Hello from miniapp!' })
await sdk.actions.close()
```

The test app under `miniapp-testapp/apps/miniapp/src/main.ts` wires buttons to
each hook, making it a good reference when building or debugging new miniapps.

---

## **PRODUCTION-READY SDK INITIALIZATION GUIDE**

### **For AI Agents: How to Implement SDK Context Loading**

This section provides a **comprehensive, battle-tested approach** for initializing the Farcaster/Towns miniapp SDK and accessing user context. Use this whenever building ANY Towns miniapp that needs user data.

### **Common Problem: SDK Context Fails to Load**

The official documentation (lines 37-38, 91-98) suggests this sequence:

```javascript
// ❌ DOCUMENTED APPROACH - Often fails in production
await sdk.isInMiniApp(timeoutMs)
await sdk.actions.ready()
const context = await sdk.context
```

**Why this fails:**
- `sdk.isInMiniApp()` can return `false` even in a valid Towns iframe
- Causes context to never load, resulting in "Anonymous" user
- No userId, channelId, spaceId available for your application
- Backend API calls fail due to missing user context

### **The Production-Ready Solution**

**STEP-BY-STEP: Implement this initialization pattern in ANY Towns miniapp:**

#### **Step 1: Import the SDK (Use ESM CDN)**

```html
<script type="module">
    import { sdk } from 'https://esm.sh/@farcaster/miniapp-sdk@0.2.1'
    
    // SDK is now available, proceed to initialization
</script>
```

**Critical**: Use version `0.2.1` (confirmed working). Version `0.2.3` returns 404.

#### **Step 2: Create the Initialization Function**

```javascript
/**
 * Initialize Towns SDK and load user context
 * @returns {Promise<Object>} SDK context with user data
 * @throws {Error} If context fails to load
 */
async function initTownsSDK() {
    let context = null
    
    // Enable verbose logging for debugging
    console.log('🔄 Initializing Towns SDK...')
    console.log('📍 Running in iframe:', window !== window.parent)
    console.log('📍 SDK available:', !!sdk)
    console.log('📍 SDK has actions:', !!sdk?.actions)
    console.log('📍 SDK has context:', !!sdk?.context)
    
    try {
        // STEP 2A: Call ready() with timeout (skip isInMiniApp check)
        console.log('🔄 Calling sdk.actions.ready()...')
        try {
            await Promise.race([
                sdk.actions.ready(),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('ready() timeout')), 8000)
                )
            ])
            console.log('✅ sdk.actions.ready() completed')
        } catch (readyError) {
            // ready() may timeout but context can still load
            console.warn('⚠️ sdk.actions.ready() timed out, continuing...')
        }

        // STEP 2B: Get context with extended timeout
        console.log('🔄 Fetching sdk.context...')
        context = await Promise.race([
            sdk.context,
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('context timeout after 10s')), 10000)
            )
        ])
        
        console.log('✅ SDK context loaded!')
        console.log('📊 Full context:', JSON.stringify(context, null, 2))
        
        // STEP 2C: Validate context contains required Towns data
        if (!context?.towns?.user?.userId) {
            throw new Error('Context missing Towns user data')
        }
        
        // Log verification
        console.log('✅ User context verified:', {
            userId: context.towns.user.userId,
            username: context.user?.displayName || context.user?.username,
            walletAddress: context.towns.user.address,
            channelId: context.towns.channelId,
            spaceId: context.towns.spaceId,
            spaceName: context.towns.spaceName,
            channelName: context.towns.channelName
        })
        
        return context
        
    } catch (error) {
        console.error('❌ SDK initialization failed:', error)
        console.error('Stack:', error.stack)
        
        // Show user-friendly error
        showError('Failed to load user context. Please refresh and try again.')
        throw error
    }
}

// Helper for user-facing errors
function showError(message) {
    const errorEl = document.getElementById('error-message')
    if (errorEl) {
        errorEl.textContent = message
        errorEl.style.display = 'block'
    }
}
```

#### **Step 3: Call on Page Load**

```javascript
// Global context variable
let userContext = null

// Initialize when page loads
(async function() {
    try {
        // Show loading state
        document.getElementById('loading').style.display = 'block'
        document.getElementById('main-content').style.display = 'none'
        
        // Initialize SDK and get context
        userContext = await initTownsSDK()
        
        // Update UI with user data
        displayUserInfo(userContext)
        
        // Hide loading, show content
        document.getElementById('loading').style.display = 'none'
        document.getElementById('main-content').style.display = 'block'
        
    } catch (error) {
        // Handle initialization failure
        document.getElementById('loading').style.display = 'none'
        document.getElementById('error-screen').style.display = 'block'
    }
})()
```

#### **Step 4: Display User Information in Your UI**

```javascript
/**
 * Update UI elements with user data from context
 * @param {Object} context - SDK context object
 */
function displayUserInfo(context) {
    // Username/Display Name
    const displayName = context.user?.displayName || 
                       context.user?.username || 
                       'User'
    document.getElementById('username').textContent = displayName
    
    // Wallet Address (shortened)
    const userId = context.towns.user.userId
    document.getElementById('wallet-address').textContent = 
        userId.slice(0, 6) + '...' + userId.slice(-4)
    
    // Profile Picture
    const avatarEl = document.getElementById('avatar')
    if (context.user?.pfpUrl) {
        avatarEl.style.backgroundImage = `url(${context.user.pfpUrl})`
        avatarEl.style.backgroundSize = 'cover'
        avatarEl.textContent = ''
    } else {
        // Fallback to initials
        avatarEl.textContent = displayName.charAt(0).toUpperCase()
    }
    
    // Space/Channel Context (if needed)
    document.getElementById('space-name').textContent = 
        context.towns.spaceName || 'Space'
    document.getElementById('channel-name').textContent = 
        context.towns.channelName || 'Channel'
}
```

#### **Step 5: Use Context in API Calls**

```javascript
/**
 * Example: Send data to your backend with user context
 * @param {Object} formData - Your application data
 */
async function submitToBackend(formData) {
    if (!userContext) {
        throw new Error('User context not loaded')
    }
    
    const response = await fetch('/api/your-endpoint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            // Include user context for backend validation
            userId: userContext.towns.user.userId,
            channelId: userContext.towns.channelId,
            spaceId: userContext.towns.spaceId,
            
            // Your application data
            ...formData
        })
    })
    
    if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
    }
    
    return response.json()
}
```

### **Complete SDK Context Structure**

When `sdk.context` loads successfully, you receive this structure:

```javascript
{
  // Farcaster User Profile (may be partial/empty)
  "user": {
    "fid": 0,                          // Farcaster ID (may be 0)
    "displayName": "Username",         // User's display name
    "pfpUrl": "https://river.delivery/user/0x.../image",  // Profile picture
    "username": "username"             // Farcaster username
  },
  
  // ⭐ TOWNS CONTEXT - THE CRITICAL PART YOU NEED ⭐
  "towns": {
    "user": {
      // Primary user identifier (use this for backend)
      "userId": "0xF7e867eD3aB8a7D3897559b4aadA3C8C9f1cA7b3",
      
      // Primary wallet address
      "address": "0x80622ad88D8Edd037C164E2643867A0D25D8e703",
      
      // All connected wallets
      "linkedWallets": [
        {
          "address": "0x80622ad88D8Edd037C164E2643867A0D25D8e703",
          "type": "smartAccount",    // or "eoa"
          "primary": false
        },
        // ... more wallets
      ]
    },
    
    // Environment (important for multi-env apps)
    "env": "omega",                    // or "alpha"
    
    // Space/Channel Context
    "spaceId": "10136b4fca7e...",      // Current space ID (use for backend)
    "spaceName": "Space Name",         // Display name
    "channelId": "20136b4fca7e...",    // Current channel ID (use for backend)
    "channelName": "channel-name",     // Display name
    
    // Message Context (if launched from a message/thread)
    "messageId": "9edd1623cbe5c99..." // Event ID of launch context
  },
  
  // Client Information
  "client": {
    "platformType": "web",             // or "mobile"
    "added": false,                    // Whether miniapp was "added" by user
    "safeAreaInsets": {
      "top": 0,
      "bottom": 0,
      "left": 0,
      "right": 0
    }
  },
  
  // Feature Availability
  "features": {
    "haptics": false,                  // Haptic feedback available?
    "cameraAndMicrophoneAccess": false // Camera/mic access available?
  }
}
```

### **Accessing Context Data - Quick Reference**

```javascript
// ⭐ PRIMARY IDENTIFIERS (use these in your app)
const userId = userContext.towns.user.userId           // "0xF7e867eD..."
const channelId = userContext.towns.channelId          // "20136b4fca7e..."
const spaceId = userContext.towns.spaceId              // "10136b4fca7e..."

// USER DISPLAY DATA
const displayName = userContext.user?.displayName || 
                   userContext.user?.username || 
                   'User'
const profilePic = userContext.user?.pfpUrl            // May be null
const walletAddress = userContext.towns.user.address  // Primary wallet

// CONTEXT INFORMATION
const spaceName = userContext.towns.spaceName          // "Space Name"
const channelName = userContext.towns.channelName      // "channel-name"
const environment = userContext.towns.env              // "alpha" or "omega"
const messageId = userContext.towns.messageId          // Launch context

// ALL WALLETS
const wallets = userContext.towns.user.linkedWallets
wallets.forEach(wallet => {
    console.log(wallet.address, wallet.type) // "0x...", "smartAccount" | "eoa"
})
```

### **Critical Implementation Notes**

#### **1. SDK Version - Use 0.2.1**

```html
<!-- ✅ CORRECT - Use this exact version -->
<script type="module">
    import { sdk } from 'https://esm.sh/@farcaster/miniapp-sdk@0.2.1'
</script>

<!-- ❌ WRONG - These don't exist or are untested -->
@farcaster/miniapp-sdk@0.2.3  // Returns 404
@farcaster/miniapp-sdk@0.2.0  // Untested, may have issues
```

#### **2. Towns Strips Query Parameters**

**Important**: Towns removes ALL URL query parameters when opening miniapps.

```javascript
// Your bot sends miniapp URL with params:
const url = '/miniapp/app?userId=0x123&channelId=456&data=xyz'

// But your miniapp receives:
window.location.href = '/miniapp/app'  // ALL PARAMS STRIPPED!

// ✅ SOLUTION: Use SDK context - it's the ONLY way to get user data
const context = await sdk.context
const userId = context.towns.user.userId  // This is how you get it
```

**Never rely on URL parameters in Towns miniapps** - they will not be passed through.

#### **3. SDK Method Availability in 0.2.1**

Not all documented methods exist or work in SDK version 0.2.1:

```javascript
// ✅ WORKS RELIABLY
sdk.context                           // User context (primary method)
sdk.actions.ready()                   // Signal ready (may timeout safely)
sdk.actions.close()                   // Close miniapp
sdk.wallet.getEthereumProvider()      // Get wallet provider

// ⚠️ MAY FAIL
sdk.isInMiniApp()                     // Returns false incorrectly - skip it

// ❌ DOESN'T EXIST IN 0.2.1
sdk.actions.notificationOccurred()    // Not available
sdk.actions.impactOccurred()          // Not available
sdk.haptics.*                         // Exists but does nothing on web
```

#### **4. Safe SDK Action Wrapper**

Always wrap cosmetic SDK calls to prevent errors from breaking your app:

```javascript
/**
 * Safely call SDK actions that might not exist or fail
 * @param {Function} actionFn - SDK action to call
 */
async function safeSdkAction(actionFn) {
    try {
        await actionFn()
    } catch (error) {
        // Silently ignore - these are cosmetic features
        // Don't log to avoid console noise
    }
}

// Usage - won't break if method doesn't exist
await safeSdkAction(() => sdk.actions.impactOccurred('medium'))
await safeSdkAction(() => sdk.haptics.selectionChanged())
```

#### **5. Error Handling Pattern**

```javascript
let userContext = null

try {
    // Try to load context
    userContext = await initTownsSDK()
    
} catch (error) {
    // Show user-friendly error
    document.getElementById('error-message').textContent = 
        'Failed to load user data. Please refresh the page.'
    document.getElementById('error-screen').style.display = 'block'
    
    // Log for debugging
    console.error('SDK init failed:', error)
    
    // Prevent further execution
    return
}

// Only proceed if context loaded successfully
if (!userContext) {
    console.error('Context is null - cannot proceed')
    return
}

// Safe to use context now
const userId = userContext.towns.user.userId
```

### **Troubleshooting Guide**

#### **Problem: User shows as "Anonymous" or userId is "0x0000...0000"**

**Symptoms:**
- User profile not loading
- Display name shows "Anonymous"  
- Wallet address is all zeros

**Diagnosis:**
```javascript
console.log('Context loaded:', !!userContext)
console.log('Has towns property:', !!userContext?.towns)
console.log('Has userId:', !!userContext?.towns?.user?.userId)
console.log('UserId value:', userContext?.towns?.user?.userId)
```

**Solutions:**
1. **Increase timeout** - SDK may need longer to initialize:
   ```javascript
   // Try 15 seconds instead of 10
   context = await Promise.race([
       sdk.context,
       new Promise((_, reject) => setTimeout(() => reject(...), 15000))
   ])
   ```

2. **Check console logs** - Look for SDK initialization errors
3. **Verify iframe** - Must run inside Towns app, not standalone browser
4. **Wait longer** - Try adding a small delay before accessing context:
   ```javascript
   await sdk.actions.ready()
   await new Promise(resolve => setTimeout(resolve, 1000)) // Wait 1s
   const context = await sdk.context
   ```

#### **Problem: `sdk.isInMiniApp()` returns `false`**

**Symptoms:**
- `sdk.isInMiniApp()` returns `false` even when inside Towns

**Solution:**
- **Skip this check completely** - it's unreliable
- Go straight to `ready()` and `context`
- This is a known SDK issue, not your code

```javascript
// ❌ DON'T DO THIS
if (await sdk.isInMiniApp()) {
    await sdk.actions.ready()
}

// ✅ DO THIS INSTEAD
await sdk.actions.ready()  // Just call it directly
```

#### **Problem: `sdk.actions.ready()` times out**

**Symptoms:**
- Console shows "sdk.actions.ready() timed out"
- But miniapp may still work

**Solution:**
- **Continue anyway** - ready() timeout doesn't prevent context from loading
- Wrap in try-catch and proceed:
```javascript
try {
    await sdk.actions.ready()
} catch (error) {
    console.warn('ready() timed out, continuing...')
    // Don't throw - context can still load
}
const context = await sdk.context  // This may still work
```

#### **Problem: "Invalid origin for comlink proxy" warning**

**Symptoms:**
- Console shows: "Invalid origin 'https://app.towns.com' for comlink proxy"

**Solution:**
- **Ignore it** - this is a harmless warning from browser extensions
- Doesn't affect functionality
- Not your code's fault

#### **Problem: Context missing `towns` property**

**Symptoms:**
```javascript
context.towns === undefined
```

**Cause:**
- Not running in actual Towns environment
- Testing in standalone browser

**Solution:**
- **Only test in real Towns app** - open miniapp from within Towns
- SDK context only populates when running in Towns iframe
- Cannot test standalone in browser

#### **Problem: Context loads but is stale/wrong user**

**Symptoms:**
- Shows wrong user data
- Data from previous session

**Solution:**
- **Add cache busting** to miniapp URL:
```javascript
// In your bot code when sending miniapp
const url = `${baseUrl}/miniapp/app?v=${Date.now()}`
```
- Forces fresh SDK context on each open

### **Complete Implementation Checklist**

Use this checklist when implementing SDK context in ANY Towns miniapp:

- [ ] **Import SDK 0.2.1** from ESM CDN
- [ ] **Skip `isInMiniApp()` check** - go straight to `ready()`
- [ ] **Call `sdk.actions.ready()`** with 8-10 second timeout
- [ ] **Wrap ready() in try-catch** - continue if it times out
- [ ] **Get `sdk.context`** with 10-15 second timeout
- [ ] **Validate context** has `towns.user.userId`
- [ ] **Log context** to console for debugging
- [ ] **Display user data** (name, avatar, wallet)
- [ ] **Use userId, channelId, spaceId** in backend API calls
- [ ] **Add error handling** for failed initialization
- [ ] **Test in real Towns app** - not standalone browser
- [ ] **Add cache busting** to miniapp URL (`?v=${Date.now()}`)

### **Minimal Working Implementation**

Copy this as a starting point for ANY Towns miniapp:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>My Towns Miniapp</title>
    
    <!-- Required miniapp metadata -->
    <meta name="fc:miniapp" content='{"version":"1","imageUrl":"https://via.placeholder.com/400x300","button":{"title":"Open App","action":{"type":"launch_miniapp","name":"My App","url":"YOUR_URL_HERE"}}}' />
</head>
<body>
    <div id="loading">Loading...</div>
    <div id="error" style="display:none; color:red;"></div>
    <div id="app" style="display:none;">
        <h1>Welcome, <span id="username">User</span>!</h1>
        <p>Wallet: <span id="wallet"></span></p>
        <p>Space: <span id="space"></span></p>
        <p>Channel: <span id="channel"></span></p>
    </div>

    <script type="module">
        import { sdk } from 'https://esm.sh/@farcaster/miniapp-sdk@0.2.1'
        
        let userContext = null
        
        async function init() {
            try {
                console.log('🔄 Initializing SDK...')
                
                // Call ready() with timeout
                try {
                    await Promise.race([
                        sdk.actions.ready(),
                        new Promise((_, reject) => 
                            setTimeout(() => reject(new Error('timeout')), 8000))
                    ])
                    console.log('✅ ready() completed')
                } catch (e) {
                    console.warn('⚠️ ready() timeout, continuing...')
                }
                
                // Get context with timeout
                userContext = await Promise.race([
                    sdk.context,
                    new Promise((_, reject) => 
                        setTimeout(() => reject(new Error('timeout')), 10000))
                ])
                
                console.log('✅ Context:', userContext)
                
                // Validate
                if (!userContext?.towns?.user?.userId) {
                    throw new Error('Missing user data')
                }
                
                // Update UI
                document.getElementById('username').textContent = 
                    userContext.user?.displayName || 'User'
                document.getElementById('wallet').textContent = 
                    userContext.towns.user.userId.slice(0, 10) + '...'
                document.getElementById('space').textContent = 
                    userContext.towns.spaceName
                document.getElementById('channel').textContent = 
                    userContext.towns.channelName
                
                // Show app
                document.getElementById('loading').style.display = 'none'
                document.getElementById('app').style.display = 'block'
                
            } catch (error) {
                console.error('❌ Init failed:', error)
                document.getElementById('loading').style.display = 'none'
                document.getElementById('error').style.display = 'block'
                document.getElementById('error').textContent = 
                    'Failed to load. Please refresh.'
            }
        }
        
        init()
    </script>
</body>
</html>
```

### **Summary: Production-Ready Pattern**

```javascript
// ✅ PROVEN WORKING PATTERN (December 2024)

import { sdk } from 'https://esm.sh/@farcaster/miniapp-sdk@0.2.1'

// 1. Skip isInMiniApp() check
// 2. Call ready() with 8s timeout (ignore timeout errors)
// 3. Get context with 10s timeout
// 4. Validate towns.user.userId exists
// 5. Use context data in your app

// Access user data:
context.towns.user.userId       // Primary identifier
context.towns.channelId         // Current channel
context.towns.spaceId           // Current space
context.user.displayName        // Display name
context.user.pfpUrl             // Profile picture
context.towns.user.address      // Wallet address
context.towns.user.linkedWallets // All wallets
```

**This pattern is tested and confirmed working in production Towns miniapps.**

---

## **For AI Agents: Quick Implementation Guide**

When asked to "implement SDK context" or "get user data" in a Towns miniapp:

1. **Import SDK 0.2.1** - Use exact version `@farcaster/miniapp-sdk@0.2.1`
2. **Skip `isInMiniApp()`** - Don't use it, it returns false incorrectly
3. **Call `ready()` + `context`** - With 8s and 10s timeouts respectively  
4. **Wrap in try-catch** - Handle timeout gracefully
5. **Validate `towns.user.userId`** - Ensure it's not undefined or zeros
6. **Log everything** - Use console.log extensively for debugging
7. **Never use URL params** - Towns strips them, use SDK context only

Follow the "Minimal Working Implementation" above as your template.
