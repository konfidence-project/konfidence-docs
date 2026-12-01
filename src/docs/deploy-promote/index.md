---
title: Deploy & Promote
description: Deploy an immutable application version to a stage and promote the same version without rebuilding.
outline: [2, 3]
---

# Deploy & Promote

Deploy a vector to a delivery checkpoint, then promote the same application version to the next stage without rebuilding it. These guides are for release and delivery teams and operators; application developers also configure how their services are discovered.

Before deploying, you need a published vector and a landscape with ready deployment targets. Use [Build & Assemble](../build-assemble/index.md) to create a vector and [Install & Configure](../install-configure/index.md#prepare-delivery-environments) to prepare the landscape.

For external traffic, prepare your Service using [Expose a Service through stage ingress](../develop-integrate/advanced-features/expose-service.md) under Build & Assemble, and coordinate gateway setup with your platform team.

## Run delivery

Use these guides to deploy an application version and move it through your delivery checkpoints:

- [Create a stage and deploy a vector](../deploy-operate/manage-delivery/stages.md) creates a delivery checkpoint, selects its exact application version, and shows how to inspect the desired and active versions.
- [Set up and run promotion flows](../deploy-operate/manage-delivery/promote-vectors.md) moves the same vector through stages and applies approval gates without rebuilding it.

Product managers and engineering leaders can use [Promotions and delivery flow](../core-concepts/delivery-flow.md) to understand release decisions before using the dashboard.

## Service discovery

Use [Add deployment results to an artifact](../develop-integrate/vector-data/deployment-results.md) so sibling services can discover a Kubernetes Service.

## Related information

Use [Landscapes and stages](../core-concepts/landscapes-and-stages.md) to understand delivery checkpoints and [Reference](../reference/index.md) for exact fields and commands.
