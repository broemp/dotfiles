return {
  {
    "mfussenegger/nvim-lint",
    opts = function(_, opts)
      local lint = require("lint")

      local function proto_root(bufnr)
        return vim.fs.root(bufnr or 0, { "buf.yaml", "buf.work.yaml", "go.mod", ".git" })
          or vim.fn.getcwd()
      end

      lint.linters.api_linter = {
        cmd = "api-linter",
        stdin = false,
        append_fname = true,
        args = function()
          return { "--output-format", "json", "-I", proto_root() }
        end,
        stream = "stdout",
        ignore_exitcode = true,
        env = nil,
        cwd = proto_root,
        parser = function(output)
          if output == "" then
            return {}
          end
          local ok, decoded = pcall(vim.json.decode, output)
          if not ok or type(decoded) ~= "table" then
            return {}
          end
          local diagnostics = {}
          for _, file_result in ipairs(decoded) do
            for _, problem in ipairs(file_result.problems or {}) do
              local loc = problem.location or {}
              local start_pos = loc.start_position or {}
              local end_pos = loc.end_position or start_pos
              table.insert(diagnostics, {
                lnum = (start_pos.line_number or 1) - 1,
                col = (start_pos.column_number or 1) - 1,
                end_lnum = (end_pos.line_number or start_pos.line_number or 1) - 1,
                end_col = (end_pos.column_number or start_pos.column_number or 1) - 1,
                message = problem.message or "",
                code = problem.rule_id,
                source = "api-linter",
                severity = vim.diagnostic.severity.WARN,
              })
            end
          end
          return diagnostics
        end,
      }

      opts.linters_by_ft = opts.linters_by_ft or {}
      opts.linters_by_ft.proto = vim.list_extend(opts.linters_by_ft.proto or {}, { "api_linter" })
    end,
  },
}
