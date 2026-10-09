# dotfiles

Managed with [chezmoi](https://chezmoi.io). Targets macOS and Linux.

## Layout

| Source | Target |
|---|---|
| `dot_zshenv` | `~/.zshenv` (sets `ZDOTDIR=~/.config/zsh`) |
| `dot_config/zsh/dot_zshrc` | loads `conf.d/*.zsh` in order, then secrets and `local.zsh` |
| `dot_config/zsh/conf.d/` | options, env, path, aliases, completion, prompt, keys, plugins, nvm |
| `dot_config/zsh/functions/` | autoloaded functions (`y`, `ss`, `zsh-bench`, `zsh-recache`, ...) |
| `dot_config/zsh/themes/` | syntax-highlighting theme |
| `dot_config/starship.toml` | starship prompt |
| `.chezmoiexternal.toml` | zsh plugins (git clones into `~/.local/share/zsh/plugins`) |
| `run_onchange_before_install-packages.sh.tmpl` | installs CLI tools (brew / apt) |

Untracked, per machine: `~/.config/zsh/local.zsh`, generated caches in `~/.cache/zsh` and `~/.config/zsh/completions`.

## Secrets

No secrets are stored in this repo, encrypted or otherwise. `private_secrets.zsh.tmpl`
pulls them from 1Password at `chezmoi apply` time (`onepasswordRead`) and writes
`~/.config/zsh/secrets.zsh` with mode 0600.

Requirements: the 1Password desktop app unlocked, with Settings > Developer >
"Integrate with 1Password CLI" enabled, and the `op` CLI installed
(`brew install --cask 1password-cli`). Headless Linux: set `OP_SERVICE_ACCOUNT_TOKEN`.

## New machine

```sh
brew install chezmoi          # or: sh -c "$(curl -fsLS get.chezmoi.io)"
chezmoi init --apply <git-url-of-this-repo>   # prompts for git name/email/signing key
```

Without 1Password available, use `chezmoi apply --exclude=scripts` after removing the
secrets template, or create `~/.config/zsh/secrets.zsh` by hand.

## Daily use

```sh
chezmoi edit ~/.config/zsh/conf.d/30-aliases.zsh   # edit source, then
chezmoi apply
chezmoi cd                                          # git commit/push from the source dir
zsh-bench                                           # measure startup
zsh-recache                                         # clear generated caches
```
