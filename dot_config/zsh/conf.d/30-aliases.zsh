# Prefer modern tools when installed (Debian/Ubuntu name bat "batcat" and fd "fdfind")
(( $+commands[eza] ))    && alias ls='eza --icons=always'
(( $+commands[bat] ))    && alias cat='bat'
(( $+commands[batcat] )) && alias cat='batcat'
(( $+commands[zoxide] )) && alias j='z'
(( $+commands[kitten] )) && alias icat='kitten icat'

# git
alias g=git gst='git status' gd='git diff' ga='git add' gaa='git add --all'
alias gc='git commit --verbose' gcmsg='git commit --message' gco='git checkout'
alias gsw='git switch' gb='git branch' gl='git pull' gp='git push' gf='git fetch'
alias glog='git log --oneline --decorate --graph'

# cruised tasks
alias tdpp='task dev-pre-push' tdpc='task dev-pre-push' tpc='task dev-pre-push'
alias mug='task migrate-all -- drop -f && task migrate-all -- up && task gen-jet && task dev-import'
alias mugd='task migrate-cruised -- drop -f && task migrate-cruised -- up && task gen-jet && task dev-import'
alias tdi='task dev-import' tdsi='task dev-supplierdata-import' tdmi='task dev-masterdata-import'

alias dockre=docker
alias cyberchef='docker run -d -p 1337:8000 --name cyberchef mpepping/cyberchef'

# Ghostty's terminfo is often missing on remote hosts; see ghostty-ssh-setup
alias ssh='TERM=xterm-256color ssh'

alias claude-personal='CLAUDE_CONFIG_DIR=~/.claude-personal claude'
alias clp=claude-personal
