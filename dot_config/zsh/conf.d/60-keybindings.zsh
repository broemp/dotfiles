bindkey '^[[H' beginning-of-line
bindkey '^[[F' end-of-line
bindkey '^[[3~' delete-char

source $ZPLUGDIR/zsh-history-substring-search/zsh-history-substring-search.zsh
for k in '^[[A' '^[OA' '^[[1;5A'; do bindkey $k history-substring-search-up; done
for k in '^[[B' '^[OB' '^[[1;5B'; do bindkey $k history-substring-search-down; done

# Ctrl+F: fuzzy project switcher (see functions/ss)
bindkey -s '^F' 'ss\n'
