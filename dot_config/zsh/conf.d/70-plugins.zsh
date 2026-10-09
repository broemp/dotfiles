# Loaded after the first prompt via zsh-defer to keep startup fast.
# Order matters: fzf-tab after compinit and before plugins that wrap widgets,
# syntax highlighting last.
source $ZPLUGDIR/zsh-defer/zsh-defer.plugin.zsh

_late_init() {
  (( $+commands[fzf] ))    && cached_init fzf fzf --zsh
  (( $+commands[zoxide] )) && cached_init zoxide zoxide init zsh
  source $ZPLUGDIR/fzf-tab/fzf-tab.plugin.zsh
  source $ZPLUGDIR/zsh-autosuggestions/zsh-autosuggestions.zsh
  source $ZPLUGDIR/zsh-autopair/autopair.zsh
  source $ZPLUGDIR/zsh-you-should-use/you-should-use.plugin.zsh
  # Ctrl+R history (after fzf so atuin wins); keep Up arrow for substring search
  (( $+commands[atuin] ))  && cached_init atuin atuin init zsh --disable-up-arrow
  (( $+commands[mise] ))   && cached_init mise mise activate zsh
  (( $+commands[direnv] )) && cached_init direnv direnv hook zsh
}
zsh-defer _late_init

# fzf-tab: preview directories, group headers
zstyle ':fzf-tab:complete:cd:*' fzf-preview 'eza -1 --color=always $realpath 2>/dev/null'
zstyle ':fzf-tab:*' switch-group '<' '>'

# Syntax highlighting must come last
zsh-defer source $ZDOTDIR/themes/catppuccin-frappe.zsh
zsh-defer source $ZPLUGDIR/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh
