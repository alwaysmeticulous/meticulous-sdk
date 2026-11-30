# @alwaysmeticulous/local-source

Reads a local checkout for Meticulous Agent swarm: `LocalSourceBackend` serves
the files git would commit and the diff against a base ref, and
`resolveLocalGitState` describes what the working tree is being tested
against. Shared between the Meticulous CLI and the Agent swarm worker.

This package must stay free of Agent swarm prompts and must never depend on
`@alwaysmeticulous/agentic-session-generation-worker`, because the CLI that
bundles it is published.
