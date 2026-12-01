---
title: Configure signing and verification
description: Sign published application artifacts and configure artifact verification and vector signing during assembly.
outline: deep
editLink: true
lastUpdated: true
---

# Configure signing and verification

<!--
Content type (Diátaxis): How-to guide.
Audience: Application developers.
User job: Sign published artifacts and configure their verification and vector
signing in a VectorTemplate, then check that assembly succeeds.
-->

Use this guide when your application requires signed [artifacts](../../reference/glossary.md#artifact) and [vectors](../../reference/glossary.md#vector).
You will sign published artifacts, configure artifact verification and vector signing in a [`VectorTemplate`](../../reference/glossary.md#vectortemplate), and check that assembly succeeds.

## Prerequisites

Before you begin, make sure you have:

- A running Kubernetes cluster with Konfidence custom resource definitions (CRDs) installed.
- Global administrator permissions for the current workflow. Konfidence administrator permissions alone are not sufficient.
- The `kden` and `kubectl` command-line tools.
- Published application artifacts in an Open Container Initiative (OCI) registry. Follow [Publish artifacts](../artifact-types/publish-artifacts.md) to create and publish their Open Component Model (OCM) component versions.
- The registry address and credentials for accessing your artifacts and uploading the vector.
- An RSA key pair for artifact signing and a separate RSA key pair for vector signing.
- An existing Konfidence [project](../../reference/glossary.md#project) and its namespace for the credential secrets and `VectorTemplate`. See [Create a project](../../deploy-operate/control-access/projects.md).

Coordinate credential setup with your administrator before you begin.
Reuse existing CLI credentials and assembly secrets when available, and skip their setup instructions below.
Use the corresponding signature names and secret references throughout the examples.

The examples sign `payment-hub:1.0.0`, point the `edge` alias to that version, and reference `payment-hub:edge` during assembly.
Adapt the examples to your own artifacts and replace the registry addresses, key paths, key material, and namespace placeholders before using them.

## Configure CLI credentials

Configure the CLI credentials before you sign an artifact.
The CLI loads them from `~/.ocmconfig`.
Use the following configuration to supply your artifact-signing key and registry credentials:

```yaml
# ~/.ocmconfig
type: generic.config.ocm.software/v1
configurations:
  - type: credentials.config.ocm.software/v1
    consumers:
      - identities:
          - type: RSA/v1alpha1
            signature: my-artifact-sig
            algorithm: RSASSA-PSS
        credentials:
          - type: Credentials/v1
            properties:
              privateKeyPEMFile: /home/user/.keys/signing-key.pem
              publicKeyPEMFile: /home/user/.keys/signing-cert.pem
      - identities:
          - type: OCIRegistry
            hostname: registry.example.com
        credentials:
          - type: Credentials/v1
            properties:
              username: konfidence
              password: <password>
```

The CLI uses `Credentials/v1` with `properties` for RSA key material.
The Kubernetes secrets used later in this guide use `RSACredentials/v1` directly.
For background, see [OCM credential resolution](https://ocm.software/docs/tutorials/understand-credential-resolution/).

## Sign the published artifact

Before assembly can verify an artifact, the artifact must carry a signature.
Run these steps locally or in your continuous integration (CI) pipeline.

1. Create `signer-spec.yaml` to select the algorithm and encoding:

   ```yaml
   type: RSASigningConfiguration/v1alpha1
   signatureAlgorithm: RSASSA-PSS
   signatureEncodingPolicy: PEM
   ```

   Use `PEM` encoding. Controllers verify against `application/x-pem-file` by default.
   For other encoding options, see [OCM signing and verification concepts](https://ocm.software/docs/concepts/signing-and-verification/).

2. Sign the published component version. Use its semantic version, not an alias:

   ```bash
   kden artifact sign \
     registry.example.com//konfidence.io/payment-hub:1.0.0 \
     --signer-spec signer-spec.yaml \
     --signature-name my-artifact-sig
   ```

   An exit code of `0` confirms that signing succeeded.

## Optional: Update the artifact alias

If you use a mutable alias, point it to the signed component version.
Signing creates a new manifest digest.
Run the alias command after signing so the alias points to the signed component version:

```bash
kden artifact alias registry.example.com//konfidence.io/payment-hub:1.0.0 edge
```

The assembly example below uses this alias.
If you skip this step, use the signed component version `registry.example.com//konfidence.io/payment-hub:1.0.0` in the `VectorTemplate` instead.

## Create credential secrets for assembly

If the required secrets already exist, skip the creation commands and reference those secrets in your `VectorTemplate`.
Otherwise, coordinate their creation with your administrator using one of the following examples.
The secrets store key material and registry credentials.
Choose either one combined secret or separate secrets, then reference them through `spec.credentials.ocm.refs` in your `VectorTemplate`.
Konfidence merges the listed secrets into a single credential graph.

secrets must be in the same namespace as the custom resource that references them.
Use your project namespace for both the secrets and the `VectorTemplate`.
To identify your project, list the available projects:

```bash
kubectl get project -A
```

Use the namespace assigned to your project wherever the examples show `<project-namespace>`.
Read it from the project's `status.namespace` field:

```bash
kubectl get project <project-name> -o jsonpath='{.status.namespace}'
```

For details about project namespaces, see [Create a project](../../deploy-operate/control-access/projects.md).

Signing requires a private key and fails immediately if it is missing.
If verification credentials contain no RSA key material, verification falls back to the system root trust store: CA-issued signatures pass, while self-signed or internal keys fail.

### Option A: Use one secret

1. Create a secret containing both signing key pairs and the registry credentials:

   ```bash
   kubectl apply -n <project-namespace> -f - <<'EOF'
   apiVersion: v1
   kind: Secret
   metadata:
     name: my-creds
     namespace: <project-namespace>
   stringData:
     .ocmconfig: |
       type: generic.config.ocm.software/v1
       configurations:
         - type: credentials.config.ocm.software/v1
           consumers:
             - identities:
                 - type: RSA/v1alpha1
                   signature: my-artifact-sig
                   algorithm: RSASSA-PSS
               credentials:
                 - type: RSACredentials/v1
                   privateKeyPEM: |
                     -----BEGIN RSA PRIVATE KEY-----
                     <base64-encoded artifact signing key>
                     -----END RSA PRIVATE KEY-----
                   publicKeyPEM: |
                     -----BEGIN CERTIFICATE-----
                     <base64-encoded artifact signing cert>
                     -----END CERTIFICATE-----
             - identities:
                 - type: RSA/v1alpha1
                   signature: my-vector-sig
                   algorithm: RSASSA-PSS
               credentials:
                 - type: RSACredentials/v1
                   privateKeyPEM: |
                     -----BEGIN RSA PRIVATE KEY-----
                     <base64-encoded vector signing key>
                     -----END RSA PRIVATE KEY-----
                   publicKeyPEM: |
                     -----BEGIN CERTIFICATE-----
                     <base64-encoded vector signing cert>
                     -----END CERTIFICATE-----
             - identities:
                 - type: OCIRegistry
                   hostname: registry.example.com
               credentials:
                 - type: Credentials/v1
                   properties:
                     username: konfidence
                     password: <password>
   EOF
   ```

2. Reference the secret under `spec` in your `VectorTemplate`. This snippet shows only the credential configuration:

   ```yaml
   credentials:
     ocm:
       refs:
         - name: my-creds
   ```

### Option B: Use separate secrets

1. Create one secret for signing keys and another for registry credentials:

   ```bash
   # Signing keys
   kubectl apply -n <project-namespace> -f - <<'EOF'
   apiVersion: v1
   kind: Secret
   metadata:
     name: my-signing-creds
     namespace: <project-namespace>
   stringData:
     .ocmconfig: |
       type: generic.config.ocm.software/v1
       configurations:
         - type: credentials.config.ocm.software/v1
           consumers:
             - identities:
                 - type: RSA/v1alpha1
                   signature: my-artifact-sig
                   algorithm: RSASSA-PSS
               credentials:
                 - type: RSACredentials/v1
                   privateKeyPEM: |
                     -----BEGIN RSA PRIVATE KEY-----
                     <base64-encoded artifact signing key>
                     -----END RSA PRIVATE KEY-----
                   publicKeyPEM: |
                     -----BEGIN CERTIFICATE-----
                     <base64-encoded artifact signing cert>
                     -----END CERTIFICATE-----
             - identities:
                 - type: RSA/v1alpha1
                   signature: my-vector-sig
                   algorithm: RSASSA-PSS
               credentials:
                 - type: RSACredentials/v1
                   privateKeyPEM: |
                     -----BEGIN RSA PRIVATE KEY-----
                     <base64-encoded vector signing key>
                     -----END RSA PRIVATE KEY-----
                   publicKeyPEM: |
                     -----BEGIN CERTIFICATE-----
                     <base64-encoded vector signing cert>
                     -----END CERTIFICATE-----
   EOF

   # OCI registry credentials
   kubectl apply -n <project-namespace> -f - <<'EOF'
   apiVersion: v1
   kind: Secret
   metadata:
     name: my-registry-creds
     namespace: <project-namespace>
   type: kubernetes.io/dockerconfigjson
   stringData:
     .dockerconfigjson: |
       {
         "auths": {
           "registry.example.com": {
             "username": "konfidence",
             "password": "<password>"
           }
         }
       }
   EOF
   ```

2. Reference both secrets under `spec` in your `VectorTemplate`. This snippet shows only the credential configuration:

   ```yaml
   credentials:
     ocm:
       refs:
         - name: my-signing-creds
         - name: my-registry-creds
   ```

## Configure artifact verification and vector signing

Before VectorAssembly can verify an artifact, it must carry a signature. Run these steps locally or in CI — see [Publish Artifacts](../artifact-types/publish-artifacts.md) for the full artifact publishing workflow.

Configure your `VectorTemplate` to verify its artifacts and sign the assembled vector.
Each signing and verification phase is optional.
If you omit `verifyArtifacts`, `verifyVector`, or `signVector`, the corresponding check or signing action is skipped.

1. Set `verifyArtifacts.signatures` to the artifact signature name to check during assembly.
2. Set `signVector.signatures` to the signature name to use for the assembled vector.
3. Reference the secrets from the previous section and apply the `VectorTemplate`.

The following assembly example uses the separate secrets from Option B.
If you chose Option A, use its credential reference instead.
The example references the `edge` alias of the `payment-hub` artifact signed earlier.

```bash
kubectl apply -n <project-namespace> -f - <<'EOF'
apiVersion: konfidence.cloud/v1alpha1
kind: VectorTemplate
metadata:
  name: my-vector
  namespace: <project-namespace>
spec:
  uploadTarget: registry.example.com//konfidence.io/my-app/vector
  components:
    - name: registry.example.com//konfidence.io/payment-hub:edge

  credentials:
    ocm:
      refs:
        - name: my-signing-creds
        - name: my-registry-creds

  # Verify every listed artifact carries this signature before assembling.
  verifyArtifacts:
    signatures:
      - name: my-artifact-sig

  # Sign the assembled vector with this key.
  signVector:
    signatures:
      - name: my-vector-sig

  # Verify the existing base vector before inheriting its artifacts.
  # verifyVector:
  #   signatures:
  #     - name: my-vector-sig
EOF
```

Any verification or signing failure stops the current reconciliation.

### Optional: Verify a base vector

If you inherit artifacts from an existing base vector, enable the commented `verifyVector` block in the example to verify that vector.
For the vector-building workflow, see [Assemble vectors](../observe-improve/build-vectors.md).

### Optional: Pin signature parameters

Add optional fields to a `Signature` entry when you need exact algorithm parameters.
The following partial example shows these fields for `verifyVector`:

```yaml
verifyVector:
  signatures:
    - name: my-vector-sig
      algorithm: RSASSA-PSS
      hashAlgorithm: SHA-256
      normalisationAlgorithm: jsonNormalisation/v4alpha1
      signatureMediaType: application/x-pem-file
      issuer: "CN=konfidence-signer,O=Example Corp"
```

Only `name` is required.
For valid values, see [OCM signing and verification concepts](https://ocm.software/docs/concepts/signing-and-verification/).

## Verify the result

Check the conditions of your `VectorTemplate` to confirm that assembly succeeded:

```bash
kubectl get vectortemplate my-vector -n <project-namespace> -o jsonpath='{.status.conditions}'
```

A successful assembly shows `type: Ready` and `status: True`.
The reason is `VectorCreated` on the first reconciliation and `NoDriftDetected` on subsequent reconciliations.

If assembly fails, check `kubectl describe vectortemplate my-vector -n <project-namespace>` for the condition and attached event.

## Troubleshooting

Use the following checks for known assembly and signature-configuration problems:

| Symptom                                                         | Likely cause                                                            | Resolution or diagnostic check                                                                                                                       |
| --------------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VectorTemplate` `Ready=Unknown`, reason `DriftDetectionFailed` | Credential secret missing, wrong key name, or not in the same namespace | Check Events with `kubectl describe vectortemplate my-vector -n <project-namespace>`, then correct the secret configuration with your administrator. |
| `algorithm` pin rejection                                       | Signed with `RSASSA-PKCS1-V1_5` but the CRD pins `RSASSA-PSS`           | Align `algorithm` in the secret consumer identity and CRD `Signature` entry.                                                                         |

After you correct the credential configuration, Konfidence retries assembly automatically on the next reconciliation.
You do not need to trigger a retry manually.
Check the conditions again as described in [Verify the result](#verify-the-result).

## Next steps

Deployment verification is configured separately on the operator.
The [`VectorDeployment`](../../reference/glossary.md#vectordeployment) controller reads its cryptographic configuration from environment variables on the operator pod.
That configuration is outside the assembly task covered here.

For the next parts of your application delivery workflow, see:

- [Assemble vectors](../observe-improve/build-vectors.md).
- [Set up and run promotion flows](../../deploy-operate/manage-delivery/promote-vectors.md).
- [Landscapes and stages](../../core-concepts/landscapes-and-stages.md) for security boundaries.

<!--
Retained for reuse: the full pipeline diagram provides conceptual context beyond this assembly-focused how-to.

## How signing flows through the pipeline

<DrawioDiagram src="/assets/diagrams/signing-and-verification-flow.drawio" />
-->

<!--
Retained for reuse: artifact construction and publishing are covered by Publish artifacts; this guide starts with a published component version.

## Push, sign, and alias artifacts

Before VectorAssembly can verify an artifact, it must carry a signature. Run these steps locally or in CI — see [Publish Artifacts](../artifact-types/publish-artifacts.md) for the full artifact publishing workflow.

**Push** an artifact constructor YAML to the registry:

```bash
kden artifact push \
  --registry registry.example.com \
  --file my-artifact.yaml
```

`my-artifact.yaml` is an OCM component constructor. The `version` must be semver. The resource type must be `cloud.konfidence.artifact.manifest` with a `file/v1` input:

```yaml
# my-artifact.yaml
components:
  - name: konfidence.io/payment-hub
    version: 1.0.0
    provider:
      name: konfidence.io
    resources:
      - name: manifest
        type: cloud.konfidence.artifact.manifest
        input:
          type: file/v1
          path: artifact-manifest.json
```

The file at `input.path` must be valid JSON:

```json
{"type": "helm.konfidence.cloud", "allowReuse": true}
```
-->

<!--
Retained for reuse: promotion behavior belongs with delivery-flow concepts rather than the assembly procedure.

## Promotions do not verify

A promotion re-points a target stage at a vector version that already exists in the registry. It never rebuilds, re-signs, or transfers OCM content, so there is nothing to verify and no registry access to authenticate at promotion time.

Verification still guards both ends of every promotion chain:

- **At assembly** — the `VectorTemplate` verifies its artifacts (and optionally its base vector) and signs the assembled vector, as shown above.
- **At deployment** — the `VectorDeployment` controller re-verifies the vector and its artifacts before rollout, as shown below.

Because the selected vector was signed at assembly and is re-verified at deployment, moving it between stages needs no additional signature check.
-->

<!--
Retained for reuse: operator configuration and diagnostics belong in a separate deployment-verification procedure.

## Configure VectorDeployment verification

The VectorDeployment controller reads its crypto configuration from environment variables on the operator pod — not from the CRD:

```bash
kubectl set env deployment/<operator-deployment> \
  KONFIDENCE_DEPLOYMENT_VECTOR_SIGNATURES=my-vector-sig \
  KONFIDENCE_DEPLOYMENT_ARTIFACT_SIGNATURES=my-artifact-sig \
  KONFIDENCE_DEPLOYMENT_CREDENTIALS_SECRET_NAME=my-signing-creds \
  KONFIDENCE_DEPLOYMENT_CREDENTIALS_SECRET_NAMESPACE=<operator-namespace> \
  -n <operator-namespace>
```

Verify the env vars are set and the operator pod has restarted:

```bash
kubectl rollout status deployment/<operator-deployment> -n <operator-namespace>
kubectl set env deployment/<operator-deployment> --list -n <operator-namespace> | grep KONFIDENCE_DEPLOYMENT
```

### Deployment troubleshooting

| Symptom | Likely cause | Where to look |
|---|---|---|
| VectorDeployment `VectorDownloaded` never `True` | Env vars not set or credential secret not found | `kubectl logs deployment/<operator-deployment> -n <operator-namespace>` |
-->

<!--
Retained for reuse: the default-behavior table is reference material; its task-relevant effects are retained beside credential and signature configuration above.

## Default behaviors when fields are omitted

| Omitted field | Effect |
|---|---|
| `verifyArtifacts`, `verifyVector`, or `signVector` block | That check is skipped entirely; the pipeline proceeds without it |
| RSA key material missing from credential secret — verify | Falls back to system root trust store; CA-issued signatures pass, self-signed or internal keys fail |
| RSA key material missing from credential secret — sign | Fails immediately; a private key is always required |
-->

<!--
Retained for reuse: background reading moved out of the prerequisites; credential resolution is linked beside CLI configuration.

## Next steps

- [Assemble vectors](../observe-improve/build-vectors.md)
- [Set up and run promotion flows](../../deploy-operate/manage-delivery/promote-vectors.md)
- [Landscapes and stages — security boundaries](../../core-concepts/landscapes-and-stages.md)
-->
