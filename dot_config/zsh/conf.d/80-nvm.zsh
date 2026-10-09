# Lazy-load nvm on first use of nvm/node/npm/npx/yarn
[[ -s $NVM_DIR/nvm.sh ]] || return 0
_nvm_labels=(nvm node npm npx yarn)
_nvm_load() {
  unset -f $_nvm_labels _nvm_load; unset _nvm_labels
  source $NVM_DIR/nvm.sh
  [[ -s $NVM_DIR/bash_completion ]] && source $NVM_DIR/bash_completion
}
for _l in $_nvm_labels; do eval "$_l() { _nvm_load; $_l \"\$@\"; }"; done
unset _l
