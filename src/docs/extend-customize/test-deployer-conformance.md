---
title: "Test a deployer"
description: "Prepare your test cluster, configure a conformance preset, and run tests against your deployer."
outline: deep
editLink: true
lastUpdated: true
---

# Test a deployer

Use the conformance suite to check your deployer against the [deployer specification](https://github.com/konfidence-project/konfidence/blob/main/conformance/specs/deployer.md). Prepare reusable Kubernetes resources in a _preset namespace_ and run `kden-conformance` against it.

## Overview

To test your deployer:

1. Prepare a test cluster with the deployer and its dependencies installed.
2. Create a preset with the artifact reference, deployment-target configuration, and any required credentials.
3. Run the suite against your cluster.
4. Inspect the results, update your deployer, and repeat.

The suite derives its test cases from your inputs. It creates an isolated namespace for each case and cleans up its generated resources. Your source preset remains unchanged.

## Before you begin

Have the following tools and access ready:

- `kubectl` and a kubeconfig for your test cluster.
- A `kden-conformance` binary matching the Konfidence CRD version you install.
- Kubernetes permissions to prepare the preset and to create, read, and delete the test namespaces and resources.

::: danger Use a dedicated test environment
The suite creates, modifies, and deletes deployment resources. Your deployer may also change resources in its target runtime. Do not use a production cluster or credentials that grant access to production infrastructure.
:::

## 1. Prepare your cluster

Install the matching Konfidence CRDs, start the deployer you want to test, and prepare its dependencies. Also provide any infrastructure required by your test application.

For the Kubernetes Landscape Orchestrator, follow [Install the Kubernetes deployer](../deploy-operate/install/deployer/kubernetes.md). A complete Konfidence control plane and a project, landscape, stage, and vector hierarchy are not required for conformance testing.

## 2. Create your preset

Create a namespace dedicated to your test inputs. In that namespace, provide:

- One ConfigMap containing the application artifact reference, annotated with `konfidence.cloud/conformance: artifact`.
- One DeploymentTarget containing your deployer configuration, annotated with `konfidence.cloud/conformance: deployment-target`.
- Optional Secrets and ConfigMaps needed to configure the target.
- Optional registry Secrets if your artifact requires authentication.

Use a small OCM artifact that your deployer can deploy without manual intervention. It needs exactly one `konfidence-manifest` and the resources required for deployment. Task manifests are not required. Reference the artifact by its OCI image tag or digest.

This example creates a preset for Helm support in the Kubernetes Landscape Orchestrator:

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: conformance-helm
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: conformance-artifact
  namespace: conformance-helm
  annotations:
    konfidence.cloud/conformance: artifact
data:
  artifactReference: ghcr.io/konfidence-project/example-app/component-descriptors/github.com/konfidence-project/example-app/interviews:0.1.0-9c3afb4
---
apiVersion: konfidence.cloud/v1alpha1
kind: DeploymentTarget
metadata:
  name: conformance-target
  namespace: conformance-helm
  annotations:
    konfidence.cloud/conformance: deployment-target
spec:
  artifactType: helm.konfidence.cloud
```

Replace the artifact reference and target configuration for your deployer. The artifact's type must match `artifactType`. For the Kubernetes Landscape Orchestrator, omitting target `parameters` selects the local cluster.

After creating the resources in your cluster, inspect the preset:

```bash
kubectl --namespace conformance-helm get configmap conformance-artifact -o yaml
kubectl --namespace conformance-helm get deploymenttarget conformance-target -o yaml
```

The annotations identify the artifact ConfigMap and DeploymentTarget, regardless of their names. Provide exactly one of each in the preset namespace and run each artifact type separately.

### Add configuration and credentials if needed

Skip this section if your artifact is public and the target needs no extra configuration.

For a target that needs configuration, create the required Secrets or ConfigMaps in the preset namespace and reference them from your DeploymentTarget. For example, a deployer can reference a Secret through `spec.parameters`:

```yaml
spec:
  artifactType: app.example.com
  parameters:
    kind: Secret
    name: target-credentials
```

Use the configuration format expected by your deployer. For a private artifact, also provide registry Secrets containing `.dockerconfigjson` or `.ocmconfig` data.

Supporting Secrets and ConfigMaps do not need annotations or separate reference lists in a preset configuration.

## 3. Run the suite

Select your preset namespace and a directory for the results:

```bash
kden-conformance run \
  --preset-namespace conformance-helm \
  --report-dir ./conformance-results
```

The artifact reference, target configuration, and supporting resources come from the preset.

Before execution, the suite checks that the annotated artifact ConfigMap and DeploymentTarget are present and unambiguous. Each executed test gets a fresh namespace containing copies of the DeploymentTarget and all preset Secrets and ConfigMaps. Cluster-assigned metadata and source status are not copied.

## 4. Inspect the results and repeat

Read the console summary and inspect the generated reports:

| File | Purpose |
| --- | --- |
| `conformance-results/junit.xml` | Open results in a JUnit-compatible test viewer or continuous integration system |
| `conformance-results/report.json` | Inspect detailed Ginkgo scenario states and failures |

Failed required checks and setup or cleanup failures return a non-zero exit status. Check the executed-scenario count too: a run without executed checks is not evidence of conformance.

After changing your deployer, restart or redeploy it and repeat the command against the same preset. Use a different `--report-dir` to retain earlier results; reusing a directory overwrites the report files. Review reports for sensitive environment details before sharing them.

The suite cleans up its generated resources, not your preset. If cleanup fails, inspect the generated namespace reported in the error. Do not delete the preset namespace unless you want to remove your reusable test inputs.

If setup fails, check that the namespace contains exactly one artifact ConfigMap and one DeploymentTarget with the required annotations, target references match the supporting resource names, registry credentials allow access to the artifact, and your kubeconfig grants the required permissions.
