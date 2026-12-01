---
title: Install & Configure
description: Prepare and install Konfidence and your deployer, then configure team access and delivery environments.
outline: [2, 3]
---

# Install & Configure

Prepare your installation, choose a deployer, and connect Konfidence to your teams and delivery environments. These guides are for platform teams, administrators, and operators who own installation, access, and infrastructure.

These guides follow the Kubernetes deployer. You can choose a different deployer if needed; its installation and configuration are documented in its respective README rather than in detail here.

For a local evaluation, the [Quickstart](../getting-started/quickstart.md) installs a working example.

## Prepare

Review these guides before choosing your installation settings:

- [System architecture](../deploy-operate/plan/system-architecture.md) explains which components run centrally and how delivery management, deployers, and landscapes work together.
- [Plan for high availability](../deploy-operate/plan/high-availability.md) covers replicas, session storage, and external dependencies.
- [Gateway routing](../deploy-operate/plan/gateway-routing.md) explains the routing contract and prerequisites for directing external traffic to Kubernetes stages.

## Install the platform

Start with [Choose a deployer](../deploy-operate/install/deployer/overview.md) to select the runtime and artifact types your applications need. The [Kubernetes deployer](../deploy-operate/install/deployer/kubernetes.md) supports Helm and Kustomize delivery through Flux; check its supported types and target parameters with application developers before they package artifacts.

Use these guides to install the platform and connect it to your organization:

1. [Install Konfidence](../deploy-operate/install/konfidence-installation.md) installs and verifies the operator and API server.
2. [Give teams access to the dashboard and API](../deploy-operate/install/expose-api.md) publishes both interfaces and configures login through your identity provider.
3. [Install the Kubernetes deployer](../deploy-operate/install/deployer/kubernetes.md) adds Helm and Kustomize deployment capabilities. If you chose another deployer, follow its README.
4. [Connect artifact registries](../deploy-operate/install/connect-registries.md) configures control plane credentials, then deployer credentials after you create a landscape.

Konfidence and the Kubernetes deployer use separate Helm charts. Installing the platform provides delivery management; installing the deployer provides the capabilities that execute deployments.

### Choose and install deployers

Use [Choose a deployer](../deploy-operate/install/deployer/overview.md) to check available implementations and supported artifact types. The [Kubernetes deployer guide](../deploy-operate/install/deployer/kubernetes.md) covers installation, target parameters, and deployment results.

#### Supported gateways

For Kubernetes stage ingress, follow the guide for your Gateway API implementation:

- [Envoy Gateway](../deploy-operate/install/deployer/kubernetes/envoy-gateway.md) configures Envoy to route external traffic to stages.
- [Istio](../deploy-operate/install/deployer/kubernetes/istio.md) configures Istio as the stage ingress gateway.
- [Traefik](../deploy-operate/install/deployer/kubernetes/traefik.md) configures Traefik as the stage ingress gateway.

Review [Gateway routing](../deploy-operate/plan/gateway-routing.md) for the shared routing contract and prerequisites.

## Administer projects and access

Prepare project access for people and automation:

1. [Create a project](../deploy-operate/control-access/projects.md) to group its delivery resources.
2. [Grant teams access to a project](../deploy-operate/control-access/access-control.md) to assign project roles.
3. [Grant CI pipelines access](../deploy-operate/control-access/grant-ci-access.md) to automate delivery tasks.

## Prepare delivery environments

Platform teams and operators prepare the destinations that stages use:

1. [Create a landscape](../deploy-operate/manage-delivery/landscapes.md) to establish an environment and its namespace.
2. [Configure deployment targets for a landscape](../deploy-operate/manage-delivery/deployment-targets.md) for the artifact types your chosen deployer supports.

### Configure landscape services

Landscape services run alongside applications. Create a landscape before installing services in its namespace:

- [Choose landscape services](../deploy-operate/install/runtime-components/overview.md) based on your application's runtime needs.
- [Install the Vector Data Service](../deploy-operate/install/runtime-components/vector-data-service.md) when applications need vector configuration, feature flags, or deployment results.

## Next steps

Application developers can continue with [Build & Assemble](../build-assemble/index.md) to publish artifacts, define application configuration, and assemble vectors. Release and delivery teams with an existing vector can go to [Deploy & Promote](../deploy-promote/index.md#run-delivery) to create stages and run promotion flows.
