typeset -U path fpath
path=(
  $HOME/.local/bin
  $HOME/go/bin
  $BUN_INSTALL/bin
  $PNPM_HOME
  ${HOMEBREW_PREFIX:+$HOMEBREW_PREFIX/opt/mysql-client@8.0/bin}
  $path
)
# drop non-existent entries
path=($^path(N-/))
