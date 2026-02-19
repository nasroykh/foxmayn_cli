# foxmayn-cli

Scaffold project templates with a single command.

## Usage

```bash
npx foxmayn-cli <template> [dir]
```

| Argument   | Description                           | Default       |
| ---------- | ------------------------------------- | ------------- |
| `template` | Template to scaffold (see list below) | required      |
| `dir`      | Directory to clone into               | `.` (current) |

## Templates

| Name      | Description      |
| --------- | ---------------- |
| `website` | Website template |
| `app`     | App template     |

## Examples

```bash
# Scaffold a website into a new folder
npx foxmayn-cli website my-site

# Scaffold an app into the current directory
npx foxmayn-cli app
```

After scaffolding, install dependencies and start the dev server:

```bash
pnpm install && pnpm dev
```

## Requirements

- Node.js ≥ 18

## License

ISC
