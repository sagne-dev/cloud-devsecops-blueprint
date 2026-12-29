# ADR-007: Use a distroless, digest-pinned runtime image

- Status: Accepted
- Date: 2026-12-26

## Context

The image needs Node.js and the compiled application, and nothing else. Every extra tool adds vulnerabilities to track and gives an attacker more to work with.

## Decision

- **Multi-stage build.** TypeScript and development packages stay in the build stage.
- **Distroless Node 24 runtime.** It has no shell, npm or package manager.
- **Base images pinned by digest**, so a rebuild cannot silently use a different image.
- **Non-root user 65532**, with application files owned by root so the process cannot change its own code.
- **Allowlist `.dockerignore`.** New files stay out of the image unless they are added deliberately.
- **One image for the API and migrations.** Only the command differs, so both always match.

## Consequences

- There is no shell for debugging inside the container. Use logs, or run a one-off Node command.
- Pinned digests do not receive security fixes until someone updates them. Phase 3 should automate update proposals.
- ECS ignores the Docker `HEALTHCHECK`, so the ECS task definition repeats the command. Change both together.
- Alpine was considered. It is smaller to download, but includes a shell and package manager and uses a different C library from most Node.js builds.
