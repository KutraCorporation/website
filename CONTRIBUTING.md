# Contributing

Thank you for your interest in improving the Kutra Website. Contributions
including bug reports, documentation improvements, and code changes are welcome.

## Before You Start

- For substantial changes, open an issue first to discuss the proposed approach.
- Check existing issues and pull requests to avoid duplicating work.
- Keep contributions focused and follow the project's existing conventions.
- Be respectful and follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Development Setup

1. Install a supported Node.js version and npm.
2. Clone the repository and install dependencies:

   ```sh
   git clone https://github.com/KutraCorporation/website.git
   cd website
   npm ci
   ```

3. Configure the environment variables required for the feature you are working
   on. Do not commit credentials, private keys, or local environment files.
4. Start the development server:

   ```sh
   npm run dev
   ```

## Changes and Validation

- Make the smallest change that fully addresses the issue.
- Preserve the existing behavior outside the scope of your change.
- Update relevant documentation and translations when needed.
- Run the checks relevant to your change before opening a pull request:

  ```sh
  npm run lint
  npm run build
  ```

- Include or update tests when the change affects behavior and suitable tests
  exist. Explain any checks you could not run.

## Commit Messages

Use the Conventional Commits format:

```text
<type>[optional scope]: <description>
```

Examples:

```text
feat(i18n): add a translation for the contact page
fix(seo): correct the localized canonical URL
docs: clarify the local development setup
```

Use a concise, imperative description. Common types include `feat`, `fix`,
`docs`, `refactor`, `test`, `build`, and `chore`.

## Pull Requests

- Create a topic branch from the latest `main` and submit a pull request against
  `main`.
- Describe the problem and the solution, link related issues, and note relevant
  validation results.
- Include screenshots for user-visible changes when helpful.
- Keep the pull request focused; separate unrelated changes.
- Be responsive to review feedback and update the pull request as needed.

By submitting a contribution, you agree that it may be distributed under the
project's [Apache License 2.0](LICENSE).
