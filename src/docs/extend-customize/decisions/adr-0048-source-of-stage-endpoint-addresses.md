---
id: ADR-0048
title: "Source of stage endpoint addresses"
description: "Compares administrator-configured addresses with addresses read from edge routes for showing a stage's exposed services in the dashboard."
status: draft
date_proposed: 2026-10-09
authors: [AnsgarH1]
category: Architecture Pattern
impact: Medium
dependencies: [ADR-0037, ADR-0042, ADR-0043, ADR-0046]
pageClass: adr
outline: deep
---

# ADR-0048: Source of stage endpoint addresses

<AdrHeader />

## Context

Users need dashboard links to the services a stage exposes. They should find these addresses without reading Kubernetes resources or asking the cluster administrator.

Earlier decisions settle who owns routing:

- [ADR-0037](./adr-0037-ingress-routing-and-activation.md) gives the cluster administrator all Gateways and the edge. The administrator's edge HTTPRoutes map external hostnames and paths to a stage and a service. They set the `x-konfidence-stage` and `x-konfidence-service` headers and forward the request to `konfidence-router`.
- Konfidence keeps one HTTPRoute per stage on `konfidence-router`. It matches only the two headers and never sees the external hostname or path. Any hostname and path scheme works.
- [ADR-0043](./adr-0043-provision-konfidence-router.md) lets Konfidence provision `konfidence-router`. The edge stays with the administrator.
- North-south exposure is opt-in. The Service annotation `konfidence.cloud/exposed-port-name` selects the routed port. The Kubernetes deployer publishes it as `IngressExposedPortName` in the `http-k8s-service` deployment result. A stage without exposed results has no stage route.

Konfidence therefore knows which deployment results a stage exposes, but not the address that clients use. This record decides where that address comes from. It does not change who owns routing.

Three more facts constrain the choice:

- The [deployer specification](./adr-0046-deployer-specification-and-conformance.md) does not require a deployer to perform activation or routing. A later version defines activation executors and their capabilities. Deployment results have an opaque `spec`, and the specification calls `http-k8s-service` an example, not a universal type.
- Other deployers expose content differently. The [static content deployer](./adr-0042-static-cdn-deployer.md) activates through Jobs that the user owns and does not use Gateway API. Its deployment result names a storage location and an optional path. The administrator's serving layer maps a hostname to a stage.
- The name of a `StageVersion` includes the Stage's `metadata.generation`. Every change to `Stage.spec` creates a new StageVersion. Addresses must not live there, so that editing an address triggers no delivery work. Changes to annotations and to the status leave the generation unchanged.

### Out of scope

Earlier drafts considered declarative endpoints: a stage operator declares the address, and Konfidence configures the edge to match. ADR-0037 and ADR-0043 keep the edge with the administrator, and the deployer specification keeps routing optional. Declarative endpoints would reverse both, so this record does not consider them.

This record covers the address that the dashboard shows. It does not cover passing addresses into artifacts or into a serving layer, for example the hostname-to-stage mapping that a CDN or an edge worker needs for static content. That mapping belongs to the activation executor contract of the deployer specification.

## Considered options

A prototype implements both options. It ran in a local cluster with the example application: three services that KLO deploys behind `konfidence-router`, and static files that the static content deployer uploads. Both options feed the same field of the API: a stage has a list of addresses, each with a URL, an optional deployment result name, and its source. The dashboard lists them in the stage details with actions to open and copy. The API passes on only absolute `http` and `https` URLs, because the dashboard renders them as links.

### Option 1: Administrator-configured addresses

The administrator records the external address of a stage when they create its edge route. Konfidence displays it. Editing the address changes no routing.

The administrator records one base address per stage, such as `https://test.example.com`, and full links for single services, such as `https://test.example.com/interviews`.

#### Implications

- Konfidence stores addresses outside `Stage.spec`. The prototype uses annotations on the Stage: `konfidence.cloud/address` for the base address and `address.konfidence.cloud/<deployment-result-name>` for a service. The API server reads them when it returns the stage. In the test, setting them changed neither the generation of the Stage nor its StageVersions.
- The option works for every deployer and every edge, including the static content deployer and edges without Gateway API. In the test, one more annotation covered the static files.
- KLO, the deployer specification, and ADR-0037 stay unchanged. The change is limited to the API server and the dashboard.
- The administrator maintains each address twice: in the edge route and in Konfidence. An address can go stale and does not prove reachability. A GitOps repository can keep the Stage and its edge route in one file, which puts both copies next to each other.
- An annotation has no access control of its own. Everyone who may edit the Stage may edit its addresses. A separate resource would allow separate permissions and needs a new API type.
- Konfidence cannot derive service links from the base address at low cost. The API does not return deployment results today, and only the `http-k8s-service` type says which result is exposed. Deriving links would put knowledge of one deployer's result type into the core. The prototype therefore shows the base address as the link of the stage and needs a full link for each service.
- Konfidence cannot flag a link whose deployment result the stage no longer exposes, for the same reason.

### Option 2: Addresses read from edge routes

An integration reads the administrator's edge HTTPRoutes. A rule that sets `x-konfidence-stage` and `x-konfidence-service` and forwards into the landscape namespace yields the hostnames and path matches for one stage and service. Konfidence displays them next to the exposed deployment results.

#### Implications

- The administrator maintains no second copy.
- The option works only for edges built on Gateway API HTTPRoutes. Other edges need Option 1 or their own integration.
- Every activation executor needs its own integration, because each knows only its own routes. The prototype adds a second one to the static content deployer. It matches edge rules that set only `x-konfidence-stage` against the route of its deployment results. This works in the test setup, where the serving layer sits behind the Gateway API edge. A CDN or an edge worker has no such routes. The backend of such a rule is the administrator's serving layer, so nothing ties the rule to a landscape.
- The integration cannot find edge routes by the name of their backend. Gateway API implementations name the Service of `konfidence-router` differently. The prototype matches the two headers that a rule sets and the namespace of its backend. The namespace is needed because two landscapes can each have a stage of the same name.
- An HTTPRoute carries neither scheme nor port. The prototype reads both from the listeners of the parent Gateway. The integration therefore needs read access to HTTPRoutes and Gateways in the edge namespaces, which the administrator owns. The listener port can differ from the port that clients use, for example behind a load balancer that maps ports. The reported address is then wrong. This happened in the test cluster: the listener uses port 80, clients reach it on port 8480, and no reported address opened.
- A route does not always translate into a link. The prototype reports a route only if it is accepted, has a concrete hostname, and matches on nothing but a path prefix or an exact path. Wildcard hostnames, regular expressions, and matches on headers, query parameters, or methods have no clickable form. An `Accepted` route proves neither DNS, TLS, nor reachability.
- Reported addresses need a place in the core API. The prototype adds `Stage.status.addresses`. With more than one reporter, the list must be keyed, and every reporter applies only its own entries with server-side apply. Otherwise one reporter overwrites the other. Both deployers then write to the status of a resource that the core owns, and need the permission to do so. The deployer specification needs a contract for this report. It belongs to the activation executor contract that section 8 of the specification announces.
- An activation task execution ends when the activation succeeds. The prototype reports addresses at that moment, so an edge change appears only with the next activation. In the test, a stage showed no address for its static files until its next activation. To follow edge changes and to remove stale entries in time, the integration needs its own controller that watches HTTPRoutes and Gateways in the landscape cluster. This is the larger part of the work.

### Combining the options

Both options write to different places and reach the user through the same API field. Option 2 can follow Option 1 without a change to the API or the dashboard. The prototype lists configured addresses first and labels every address with its source. It does not hide one source when both exist.

## Decision

- TODO

## Consequences

- TODO

## Open questions

- Is an annotation on the Stage enough, or do addresses need their own resource with separate permissions?
- Does the dashboard need service links at all, or is one base address per stage enough for the first version?
- If Option 2 follows: does a reported address replace a configured one for the same service, or does the dashboard show both?
- Is `Stage.status` the right place for reported addresses, or should every activation executor report them on its own resource and the core collect them?
- How does an integration learn the port and scheme that clients use, when they differ from the Gateway listener?
- How does the dashboard show an exposed service without an address? Answering this needs deployment results in the API.
