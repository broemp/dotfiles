# Loaded after the first prompt via zsh-defer to keep startup fast.
source $ZPLUGDIR/zsh-defer/zsh-defer.plugin.zsh

_late_init() {
  (( $+commands[fzf] ))    && cached_init fzf fzf --zsh
  (( $+commands[zoxide] )) && cached_init zoxide zoxide init zsh
  source $ZPLUGDIR/zsh-autosuggestions/zsh-autosuggestions.zsh
}
zsh-defer _late_init

# Syntax highlighting must come last
zsh-defer source $ZDOTDIR/themes/catppuccin-frappe.zsh
zsh-defer source $ZPLUGDIR/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh
