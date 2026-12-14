---
title: Documentation guide
description: Find the guides you need to deliver an immutable application version from development to production.
outline: [2, 3]
editLink: true
lastUpdated: true
---

# Documentation guide

Find the guides you need to deliver an immutable application version from development to production. Start with your role, or choose a section by task.

Your deployer determines which artifact types you can deliver and how they run. Use [Choose a deployer](./install-configure/install/deployer/overview.md) before preparing deployment targets or packaging your application. The [Kubernetes deployer](./install-configure/install/deployer/kubernetes.md) is the reference implementation; the selection guide lists what is available in the current release.

## Start with your role

Choose a starting point based on the work you own:

| Your role                                 | Start here                                          | What you can do                                                                                     |
| ----------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| New user                                  | [Getting started](./getting-started/index.md)       | Run Konfidence locally and deliver your first application.                                          |
| Platform team, administrator, or operator | [Install & Configure](./install-configure/index.md) | Prepare the platform, choose a deployer, install components, and configure access and environments. |
| Application developer                     | [Build & Assemble](./build-assemble/index.md)       | Publish artifacts and combine them with configuration into an immutable vector.                     |
| Release and delivery team                 | [Deploy & Promote](./deploy-promote/index.md)       | Deploy a vector to a stage and promote the same version through delivery checkpoints.               |

## Find a guide by task

The sections follow the path from planning to production:

1. [Getting started](./getting-started/index.md): learn by running a working example.
2. [Core concepts](./core-concepts/index.md): understand artifacts, vectors, landscapes, stages, deployers, and delivery flow.
3. [Install & Configure](./install-configure/index.md): prepare your installation, choose a deployer, install components, and configure platform access and delivery environments.
4. [Build & Assemble](./build-assemble/index.md): prepare your application, publish artifacts, define application configuration, and assemble an immutable application version.
5. [Deploy & Promote](./deploy-promote/index.md): create stages, deploy that version, and run promotion flows without rebuilding.

## Look up technical details

Use [Reference](./reference/index.md) while following a guide to look up resource fields, CLI commands, API endpoints, and chart values.
