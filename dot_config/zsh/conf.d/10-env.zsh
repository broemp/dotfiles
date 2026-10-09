export EDITOR=nvim VISUAL=nvim
export GOPRIVATE="bitbucket.org/check24/*"
export BUN_INSTALL="$HOME/.bun"
export PNPM_HOME="$HOME/Library/pnpm"
[[ $OSTYPE == linux* ]] && PNPM_HOME="$XDG_DATA_HOME/pnpm"
export NVM_DIR="$HOME/.nvm"

# 1Password SSH agent
case $OSTYPE in
  darwin*) _sock="$HOME/Library/Group Containers/2BUA8C4S2C.com.1password/t/agent.sock" ;;
  *)       _sock="$HOME/.1password/agent.sock" ;;
esac
[[ -S $_sock ]] && export SSH_AUTH_SOCK=$_sock
unset _sock

# fzf theme
export FZF_DEFAULT_OPTS="${FZF_DEFAULT_OPTS} --color=dark
--color=fg:-1,bg:-1,hl:#c678dd,fg+:#ffffff,bg+:#4b5263,hl+:#d858fe
--color=info:#98c379,prompt:#61afef,pointer:#be5046,marker:#e5c07b,spinner:#61afef,header:#61afef"
