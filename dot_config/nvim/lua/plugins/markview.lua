return {
  -- Disable render-markdown.nvim (conflicts with markview.nvim)
  { "MeanderingProgrammer/render-markdown.nvim", enabled = false },

  {
    "OXY2DEV/markview.nvim",
    lazy = false,
    dependencies = {
      "nvim-treesitter/nvim-treesitter",
      "nvim-tree/nvim-web-devicons",
    },
    keys = {
      { "<leader>Mt", "<cmd>Markview toggle<cr>", desc = "Toggle Markview" },
      { "<leader>Mh", "<cmd>Markview hybridToggle<cr>", desc = "Toggle Markview Hybrid" },
      { "<leader>Ms", "<cmd>Markview splitToggle<cr>", desc = "Toggle Markview Split" },
    },
    opts = {
      preview = {
        enable = true,
        enable_hybrid_mode = true,
        icon_provider = "devicons",
        debounce = 50,
        filetypes = { "markdown", "quarto", "rmd", "typst", "asciidoc" },
        ignore_buftypes = { "nofile" },

        -- Render in normal + operator-pending + command modes
        modes = { "n", "no", "c" },
        -- Show raw markdown under cursor in normal mode (hybrid)
        hybrid_modes = { "n" },
        -- Lines above/below cursor kept raw in hybrid mode
        edit_range = { 1, 1 },

        splitview_winopts = {
          split = "right",
        },
      },

      markdown = {
        enable = true,

        headings = {
          enable = true,
          shift_width = 0,
          heading_1 = {
            style = "label",
            padding_left = " ",
            padding_right = " ",
            icon = "󰼏 ",
            hl = "MarkviewHeading1",
          },
          heading_2 = {
            style = "label",
            padding_left = " ",
            padding_right = " ",
            icon = "󰎨 ",
            hl = "MarkviewHeading2",
          },
          heading_3 = {
            style = "label",
            padding_left = " ",
            padding_right = " ",
            icon = "󰼑 ",
            hl = "MarkviewHeading3",
          },
          heading_4 = {
            style = "label",
            padding_left = " ",
            padding_right = " ",
            icon = "󰎲 ",
            hl = "MarkviewHeading4",
          },
          heading_5 = {
            style = "label",
            padding_left = " ",
            padding_right = " ",
            icon = "󰼓 ",
            hl = "MarkviewHeading5",
          },
          heading_6 = {
            style = "label",
            padding_left = " ",
            padding_right = " ",
            icon = "󰎴 ",
            hl = "MarkviewHeading6",
          },
        },

        code_blocks = {
          enable = true,
          style = "block",
          label_direction = "right",
          min_width = 60,
          pad_amount = 2,
          sign = false,
        },

        block_quotes = {
          enable = true,
          wrap = true,
          default = {
            border = "▋",
            hl = "MarkviewBlockQuoteDefault",
          },
          -- GitHub-style callouts
          NOTE = {
            border = "▋",
            border_hl = "MarkviewBlockQuoteNote",
            title = true,
            icon = "  ",
            hl = "MarkviewBlockQuoteNote",
          },
          TIP = {
            border = "▋",
            border_hl = "MarkviewBlockQuoteOk",
            title = true,
            icon = "  ",
            hl = "MarkviewBlockQuoteOk",
          },
          IMPORTANT = {
            border = "▋",
            border_hl = "MarkviewBlockQuoteSpecial",
            title = true,
            icon = "  ",
            hl = "MarkviewBlockQuoteSpecial",
          },
          WARNING = {
            border = "▋",
            border_hl = "MarkviewBlockQuoteWarn",
            title = true,
            icon = "  ",
            hl = "MarkviewBlockQuoteWarn",
          },
          CAUTION = {
            border = "▋",
            border_hl = "MarkviewBlockQuoteError",
            title = true,
            icon = "  ",
            hl = "MarkviewBlockQuoteError",
          },
        },

        list_items = {
          enable = true,
          wrap = true,
          indent_size = 2,
          shift_width = 2,
          marker_minus = { text = "●", hl = "MarkviewListItemMinus", add_padding = true },
          marker_plus = { text = "◈", hl = "MarkviewListItemPlus", add_padding = true },
          marker_star = { text = "◇", hl = "MarkviewListItemStar", add_padding = true },
          marker_dot = {
            text = function(_, item)
              return string.format("%d.", item.n)
            end,
          },
          marker_parenthesis = {
            text = function(_, item)
              return string.format("%d)", item.n)
            end,
          },
        },

        tables = {
          enable = true,
        },

        horizontal_rules = {
          enable = true,
          parts = {
            {
              type = "repeating",
              text = "─",
              hl = { "MarkviewGradient1", "MarkviewGradient2", "MarkviewGradient3", "MarkviewGradient4", "MarkviewGradient5", "MarkviewGradient6", "MarkviewGradient7", "MarkviewGradient8", "MarkviewGradient9" },
              direction = "left",
            },
          },
        },

        metadata_minus = {
          enable = true,
          hl = "MarkviewCode",
          border_top = "▄",
          border_bottom = "▀",
        },
      },

      markdown_inline = {
        enable = true,

        checkboxes = {
          enable = true,
          checked = { text = "󰱒", hl = "MarkviewCheckboxChecked" },
          unchecked = { text = "󰄱", hl = "MarkviewCheckboxUnchecked" },
          pending = { text = "󰥔", hl = "MarkviewCheckboxPending" },
        },

        inline_codes = {
          enable = true,
          padding_left = " ",
          padding_right = " ",
          hl = "MarkviewInlineCode",
        },

        hyperlinks = {
          enable = true,
          default = {
            icon = "󰌹 ",
            hl = "MarkviewHyperlink",
          },
        },

        images = {
          enable = true,
          default = {
            icon = "󰥶 ",
            hl = "MarkviewImage",
          },
        },

        emails = {
          enable = true,
          default = {
            icon = " ",
            hl = "MarkviewEmail",
          },
        },

        footnotes = {
          enable = true,
          default = {
            icon = "󰯓 ",
            hl = "MarkviewFootnote",
          },
        },

        highlights = {
          enable = true,
          default = {
            padding_left = " ",
            padding_right = " ",
            hl = "MarkviewPalette6",
          },
        },
      },

      html = {
        enable = true,
      },

      latex = {
        enable = true,
      },

      experimental = {
        list_empty_line_tolerance = 3,
      },
    },
  },

  -- Ensure markdown treesitter parsers are installed
  {
    "nvim-treesitter/nvim-treesitter",
    opts = function(_, opts)
      opts.ensure_installed = opts.ensure_installed or {}
      vim.list_extend(opts.ensure_installed, { "markdown", "markdown_inline" })
    end,
  },
}
