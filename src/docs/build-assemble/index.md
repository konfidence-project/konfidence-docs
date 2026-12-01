---
title: Build & Assemble
description: Prepare applications, publish versioned artifacts, define application configuration, and assemble one immutable application version.
outline: [2, 3]
---

# Build & Assemble

Build and publish versioned artifacts in CI, then let Konfidence assemble the selected artifacts and configuration into one immutable application version, called a vector. These guides are for application developers integrating their build pipelines with Konfidence.

Before packaging artifacts, check with your platform team which [deployer](../deploy-operate/install/deployer/overview.md) and artifact types your landscapes provide. The Kubernetes deployer supports Helm and Kustomize artifacts.

## Build and publish artifacts

Prepare your application and choose the guides that match its packaging format:

- [Prepare your application](../develop-integrate/prepare-your-application.md) explains how services preserve vector context and receive runtime configuration.
- [Choose artifact types](../develop-integrate/artifact-types/index.md) compares Helm and Kustomize packaging and explains when vectors can share a deployed artifact.
- [Author a Helm artifact](../develop-integrate/artifact-types/helm.md) packages a Helm chart as a Konfidence artifact with the required manifest and naming rules.
- [Author a Kustomize artifact](../develop-integrate/artifact-types/kustomize.md) packages a Kustomize bundle with the metadata and resource naming required by the Kubernetes deployer.
- [Publish artifacts](../develop-integrate/artifact-types/publish-artifacts.md) makes versioned artifacts available in a registry so Konfidence can resolve them during assembly.

## Application configuration

Define the configuration included in an immutable application version and prepare your code to read its runtime data. These are application development and assembly tasks. Platform teams install the [Vector Data Service](../install-configure/index.md#configure-landscape-services) that supplies this data in a Kubernetes landscape.

Use these guides to add configuration and integrate it with your services:

- [Vector data overview](../develop-integrate/vector-data/overview.md) explains how authored configuration, feature flags, and deployment results reach applications.
- [Add configuration to a vector](../develop-integrate/vector-data/vector-configuration.md) includes authored values and feature flags in the application version assembled by your vector template.
- [Access vector data in your application](../develop-integrate/vector-data/access-vector-data.md) shows how code uses the vector ID to read configuration and sibling service addresses.
- [Read feature flags in your application](../develop-integrate/advanced-features/feature-flags.md) evaluates flags for the vector serving the current request through an OpenFeature client.
- [Expose a Service through stage ingress](../develop-integrate/advanced-features/expose-service.md) annotates a Kubernetes Service to select the port that receives external requests. Coordinate gateway setup with your platform team before deployment.
- [Configure signing and verification](../develop-integrate/advanced-features/configure-signing-and-verification.md) signs published artifacts, verifies them during assembly, and signs the resulting vector. Coordinate keys and credentials with your administrator.

## Assemble the application version

Use the assembly guide once your artifacts and configuration are ready:

- [Assemble vectors](../develop-integrate/observe-improve/build-vectors.md) defines a vector template that continuously assembles immutable application versions from published artifacts.

The resulting vector captures the application version you deploy and promote. See [Artifacts and vectors](../core-concepts/vectors-and-artifacts.md) for the relationship between build output and the assembled version.

## Next steps

Continue with [Deploy & Promote](../deploy-promote/index.md) to deploy the vector to a stage and move the same version through your delivery flow.
