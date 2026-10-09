# Generated completions are cached in $ZDOTDIR/completions (untracked)
comp_cache task   task --completion zsh
comp_cache sailed sailed completion zsh
comp_cache dagger dagger completion zsh

fpath=($ZDOTDIR/completions $ZPLUGDIR/zsh-completions/src $fpath)
[[ -s ~/.bun/_bun ]] && fpath+=(~/.bun)

zstyle ':completion:*' matcher-list 'm:{a-zA-Z}={A-Za-z}'
zstyle ':completion:*' list-colors "${(s.:.)LS_COLORS}"
zstyle ':completion:*' menu select
zstyle ':completion:*' use-cache yes
zstyle ':completion:*' cache-path "$XDG_CACHE_HOME/zsh/zcompcache"

autoload -Uz compinit
_zcd="$XDG_CACHE_HOME/zsh/zcompdump"; [[ -d ${_zcd:h} ]] || mkdir -p ${_zcd:h}
# full compinit (security audit) at most once a day
if [[ -n $_zcd(#qN.mh+24) || ! -f $_zcd ]]; then compinit -d $_zcd && zcompile $_zcd; else compinit -C -d $_zcd; fi
unset _zcd
[[ -s ~/.bun/_bun ]] && source ~/.bun/_bun
