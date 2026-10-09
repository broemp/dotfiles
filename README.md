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

Secrets are **never** committed in plaintext. `encrypted_private_secrets.zsh.age` is
encrypted with [age](https://age-encryption.org) to the public recipient in `.chezmoi.toml.tmpl`.
chezmoi decrypts it to `~/.config/zsh/secrets.zsh` (mode 0600) on apply.

The private key lives only in `~/.config/chezmoi/key.txt`. **Back it up (e.g. in 1Password)**;
without it the secrets can't be decrypted. To edit secrets: `chezmoi edit ~/.config/zsh/secrets.zsh`.

## New machine

```sh
# 1. install chezmoi + age (brew install chezmoi age | apt install age + chezmoi script)
# 2. put the age key in place
mkdir -p ~/.config/chezmoi && $EDITOR ~/.config/chezmoi/key.txt && chmod 600 ~/.config/chezmoi/key.txt
# 3. bootstrap
chezmoi init --apply <git-url-of-this-repo>
```

Without the key, `chezmoi apply` fails on the secrets file; use `chezmoi apply --exclude=encrypted`.

## Daily use

```sh
chezmoi edit ~/.config/zsh/conf.d/30-aliases.zsh   # edit source, then
chezmoi apply
chezmoi cd                                          # git commit/push from the source dir
zsh-bench                                           # measure startup
zsh-recache                                         # clear generated caches
```
