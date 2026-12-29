# ADR-001: Use AWS ECS Fargate for the sample workload

- Status: Accepted (Terraform written, not cloud-tested)
- Date: 2026-12-26

## Context

The blueprint needs to demonstrate container deployment without requiring the learner to manage virtual machines or a Kubernetes control plane.

## Decision

Use Amazon ECS with Fargate for the initial sample API deployment.

## Consequences

Positive:
- Managed container execution.
- Integrates with ECR, IAM, ALB, and CloudWatch.
- Avoids operating a Kubernetes cluster for this project's initial scope.

Trade-offs:
- Fargate and supporting AWS resources incur costs.
- ECS concepts and IAM/network configuration still require learning.
- Kubernetes-specific skills are not demonstrated.

Alternatives:
- EC2: more host administration.
- EKS: broader Kubernetes capabilities but materially more operational complexity and cost for this learning objective.
- Cloud Run: viable GCP alternative, but AWS is the selected learning target.
