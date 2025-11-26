# 📋 Pre-Push Checklist

Before pushing to a public GitHub repository, make sure to:

## ✅ Security & Privacy

- [ ] Remove any `.env` file from the repository
- [ ] Check that `.env` is in `.gitignore`
- [ ] Remove `tip-history.json` (contains user data)
- [ ] Check no private keys or secrets in code
- [ ] Review all commits for sensitive data
- [ ] Remove any API keys from code

## 📝 Documentation

- [ ] README.md is complete and accurate
- [ ] SETUP.md has detailed instructions
- [ ] All API key instructions are clear
- [ ] env.template is up to date
- [ ] LICENSE file is present
- [ ] CONTRIBUTING.md is present

## 🧪 Testing

- [ ] Bot starts without errors
- [ ] All slash commands work
- [ ] Miniapp loads correctly
- [ ] Tip system works
- [ ] NFT gallery works (with API key)
- [ ] Web3 actions work
- [ ] No console errors

## 📦 Files to Keep

✅ Keep these files:
- `src/` - Source code
- `public/` - Miniapp HTML
- `README.md` - Main documentation
- `SETUP.md` - Setup guide
- `AGENTS.md` - Bot development guide
- `miniapp.md` - Miniapp SDK reference
- `CONTRIBUTING.md` - Contribution guidelines
- `LICENSE` - MIT license
- `package.json` - Dependencies
- `tsconfig.json` - TypeScript config
- `.gitignore` - Git ignore rules
- `env.template` - Environment variable template
- `bun.lock` - Dependency lock file

## 🗑️ Files to Remove/Ignore

❌ Remove or ensure ignored:
- `.env` - Your actual credentials
- `tip-history.json` - User tip data
- `node_modules/` - Dependencies (ignored)
- `.DS_Store` - macOS files (ignored)
- Any terminal output files
- Any test data files

## 🚀 GitHub Repository Setup

- [ ] Create repository on GitHub
- [ ] Add description: "A comprehensive Towns Protocol bot with interactive miniapp showcasing SDK features, Web3 integrations, and best practices"
- [ ] Add topics: `towns-protocol`, `blockchain`, `web3`, `bot`, `typescript`, `bun`
- [ ] Set license to MIT
- [ ] Enable issues
- [ ] Enable discussions (optional)
- [ ] Add README.md as repository description

## 📊 Optional Enhancements

- [ ] Add screenshots to README
- [ ] Create demo video
- [ ] Set up GitHub Actions (CI/CD)
- [ ] Add badges to README
- [ ] Create GitHub templates for issues/PRs

## 🔍 Final Check

Run these commands before pushing:

```bash
# Check for sensitive data
git grep -i "password\|secret\|key\|token" --exclude-dir=node_modules

# Check gitignore is working
git status

# Verify no .env file
git ls-files | grep .env

# Clean build artifacts
bun run clean

# Test fresh install
bun install
bun run dev
```

## ✨ You're Ready!

Once all items are checked:

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: Towns SDK Showcase Bot"

# Add remote
git remote add origin https://github.com/yourusername/towns-sdk-showcase.git

# Push
git push -u origin main
```

Happy sharing! 🎉

