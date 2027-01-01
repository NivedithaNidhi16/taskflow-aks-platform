# TaskFlow – Containerized Application Deployment on Azure Kubernetes Service (AKS)

A containerized task management application deployed on **Azure Kubernetes Service (AKS)** using Docker, Azure Container Registry (ACR), Kubernetes, Azure Application Gateway Ingress Controller (AGIC), PostgreSQL, and Azure Key Vault.

This project demonstrates how a multi-tier application can be containerized, deployed, exposed, scaled, and operated using Kubernetes on Microsoft Azure.

The infrastructure was provisioned manually through the Azure Portal, while application containerization and Kubernetes resource management were performed using Docker and Kubernetes manifests.

---

## 1. Project Overview

TaskFlow is a task management application consisting of a React frontend, a Python FastAPI backend, and a PostgreSQL database.

The application is deployed on Azure Kubernetes Service, with separate Kubernetes Deployments for the frontend and backend and a StatefulSet for PostgreSQL.

Azure Application Gateway provides external application access, while the Application Gateway Ingress Controller manages routing based on Kubernetes Ingress resources.

The backend retrieves database credentials securely from Azure Key Vault through the Secrets Store CSI Driver and Azure Workload Identity.

### Key objectives

- Containerize frontend and backend applications using Docker.
- Deploy a multi-tier application on Azure Kubernetes Service.
- Understand Kubernetes Deployments, Pods, Services, StatefulSets, and Persistent Volumes.
- Configure application routing using Azure Application Gateway and AGIC.
- Implement database persistence using Kubernetes persistent storage.
- Integrate Azure Key Vault for secure database credential management.
- Configure Kubernetes health probes and resource requests and limits.
- Understand application scaling, rolling updates, service discovery, and self-healing.
- Introduce GitHub Actions for application build, image publishing, and deployment automation.

---

## 2. Architecture

### High-level architecture

```text
                    End User
                       |
                       |
                 Public Internet
                       |
                       |
             Azure Application Gateway
                       |
                       |
          Application Gateway Ingress
                 Controller
                    (AGIC)
                       |
                       |
              Kubernetes Ingress
                taskflow-ingress
                       |
                       |
              Frontend Service
                 ClusterIP
                       |
             -------------------
             |                 |
          Frontend           Frontend
            Pod                Pod
        React + Nginx      React + Nginx
             |                 |
             -------------------
                       |
                       |
              Backend Service
                  ClusterIP
                       |
             -------------------
             |                 |
          Backend           Backend
            Pod                Pod
          FastAPI            FastAPI
             |                 |
             -------------------
                       |
                       |
              PostgreSQL Service
                  ClusterIP
                       |
                       |
              PostgreSQL StatefulSet
                    postgres-0
                       |
                       |
               Persistent Volume
                   10 GiB
                       |
                       |
                Azure Managed Disk
```

**Supporting Azure services:**

- Azure Container Registry – Stores application container images.
- Azure Key Vault – Stores PostgreSQL credentials.
- Azure Workload Identity – Provides identity-based access to Azure resources.
- Secrets Store CSI Driver – Mounts Key Vault secrets into backend Pods.
- Azure Managed CSI Storage – Provides persistent storage for PostgreSQL.

### Application request flow

1. A user accesses the application through the public IP of Azure Application Gateway.
2. AGIC monitors Kubernetes Ingress resources and configures the Application Gateway accordingly.
3. Application Gateway forwards incoming HTTP traffic to the frontend Kubernetes Service.
4. The frontend Service distributes traffic between the available frontend Pods.
5. The frontend communicates with the backend API through the application's configured API routing.
6. The backend Service distributes requests across the backend Pods.
7. The backend communicates with PostgreSQL using the internal Kubernetes Service DNS name `postgres`.
8. PostgreSQL stores application data on persistent storage backed by Azure managed storage.

The frontend and backend communicate through Kubernetes networking, while the database remains accessible through an internal ClusterIP Service.

---

## 3. Technology Stack

| Category | Technology |
|---|---|
| Frontend | React 19 |
| Frontend tooling | Vite |
| Web server | Nginx |
| Backend | Python, FastAPI |
| ORM | SQLAlchemy |
| Database | PostgreSQL |
| Containerization | Docker |
| Container Registry | Azure Container Registry |
| Container Orchestration | Azure Kubernetes Service |
| Ingress | Azure Application Gateway |
| Ingress Controller | Application Gateway Ingress Controller |
| Storage | Azure Managed CSI Disk |
| Secrets Management | Azure Key Vault |
| Workload Authentication | Microsoft Entra Workload Identity |
| Secrets Integration | Secrets Store CSI Driver |
| CI/CD | GitHub Actions |

---

## 4. Azure Infrastructure

The infrastructure was provisioned manually using the Azure Portal.

### Resource configuration

| Resource | Configuration |
|---|---|
| Subscription | sandbox |
| Resource Group | rg-taskflow-k8s-dev |
| Region | Australia Southeast |
| AKS Cluster | aks-taskflow-dev |
| Kubernetes Version | 1.36.6 |
| Container Registry | acrtaskflowdev16 |
| Key Vault | kv-taskflow-dev16 |
| Application Gateway | agw-taskflow-dev |
| AKS Networking | Azure CNI Overlay |
| Cluster Identity | System Assigned Managed Identity |
| OIDC | Enabled |
| Node Pool | System node pool |
| Node Autoscaling | Enabled |
| Maximum Pods per Node | 30 |

The cluster was configured with two system nodes and public API server access for this learning environment.

### Azure Container Registry

ACR is used as the central image repository for the application.

Images:

```text
acrtaskflowdev16.azurecr.io/taskflow-frontend:1.0

acrtaskflowdev16.azurecr.io/taskflow-backend:1.0
```

Images are built locally using the respective Dockerfiles and pushed to ACR.

AKS retrieves these images to start the application containers.

### Azure Application Gateway and AGIC

Azure Application Gateway acts as the external entry point for the application.

AGIC is deployed as an AKS-managed add-on and monitors Kubernetes Ingress resources.

When an Ingress resource is created or modified, AGIC translates the configuration into the corresponding Application Gateway routing configuration.

The application uses:

- Application Gateway: `agw-taskflow-dev`
- Ingress Controller: AGIC
- Ingress Resource: `taskflow-ingress`
- Ingress Class: `azure-application-gateway`
- Namespace: `taskflow`

The learning deployment uses HTTP ingress.

---

## 5. Repository Structure

```text
taskflow-aks-platform/
│
├── .github/
│   └── workflows/
│       └── taskflow-cicd.yml
│
├── application/
│   │
│   ├── frontend/
│   │   ├── src/
│   │   ├── Dockerfile
│   │   ├── nginx.conf
│   │   ├── index.html
│   │   ├── package.json
│   │   ├── package-lock.json
│   │   └── vite.config.ts
│   │
│   └── backend/
│       ├── app/
│       ├── Dockerfile
│       ├── requirements.txt
│       └── .env.example
│
├── kubernetes/
│   │
│   ├── namespace.yaml
│   ├── serviceaccount.yaml
│   │
│   ├── frontend/
│   │   ├── frontend-deployment.yaml
│   │   └── frontend-service.yaml
│   │
│   ├── backend/
│   │   ├── backend-deployment.yaml
│   │   ├── backend-service.yaml
│   │   └── backend-secret-provider.yaml
│   │
│   ├── ingress/
│   │   └── ingress.yaml
│   │
│   └── postgres/
│       ├── headless-service.yaml
│       ├── init-configmap.yaml
│       ├── postgres-service.yaml
│       ├── secret-provider.yaml
│       ├── statefulset.yaml
│       └── storageclass.yaml
│
├── .gitignore
└── README.md
```

---

## 6. Application Containerization

The frontend and backend are independently containerized.

### Frontend

The frontend uses React and Vite.

Nginx serves the production frontend build inside the container.

Dockerfile location:

```text
application/frontend/Dockerfile
```

Build command:

```bash
docker build \
  -t taskflow-frontend:1.0 \
  ./application/frontend
```

### Backend

The backend is implemented using FastAPI and SQLAlchemy.

It exposes application API endpoints and communicates with PostgreSQL.

Dockerfile location:

```text
application/backend/Dockerfile
```

Build command:

```bash
docker build \
  -t taskflow-backend:1.1 \
  ./application/backend
```

### Push images to ACR

Authenticate to Azure and ACR:

```bash
az login

az acr login --name acrtaskflowdev16
```

Tag the images:

```bash
docker tag taskflow-frontend:1.0 \
  acrtaskflowdev16.azurecr.io/taskflow-frontend:1.0

docker tag taskflow-backend:1.1 \
  acrtaskflowdev16.azurecr.io/taskflow-backend:1.1
```

Push:

```bash
docker push acrtaskflowdev16.azurecr.io/taskflow-frontend:1.0

docker push acrtaskflowdev16.azurecr.io/taskflow-backend:1.1
```

---

## 7. Kubernetes Deployment

All application resources are deployed into a dedicated namespace:

```text
taskflow
```

### Frontend Deployment

The frontend Deployment manages two replicas.

Configuration includes:

- Container image from ACR.
- Container port: 80.
- CPU and memory requests and limits.
- Readiness probe.
- Liveness probe.

Deployment:

```text
task-frontend
```

Container:

```text
frontend
```

Service:

```text
frontend
```

The frontend Service uses ClusterIP and provides internal access to frontend Pods.

### Backend Deployment

The backend Deployment manages two replicas.

Configuration includes:

- Container image from ACR.
- Container port: 8000.
- Dedicated ServiceAccount.
- Azure Workload Identity integration.
- Key Vault CSI volume mount.
- CPU and memory requests and limits.
- Readiness and liveness probes.

Deployment:

```text
task-backend
```

Container:

```text
backend
```

Service:

```text
backend
```

Health endpoint:

```text
/api/health
```

The backend Service exposes port 8000 internally.

### Kubernetes health checks

Readiness and liveness probes are configured for both frontend and backend.

**Readiness probe**

Determines whether a container is ready to receive traffic.

If a Pod is not ready, Kubernetes removes it from the eligible Service endpoints.

**Liveness probe**

Determines whether a container is healthy.

If a container repeatedly fails its liveness probe, Kubernetes restarts it.

These probes help Kubernetes maintain application availability during failures and restarts.

---

## 8. PostgreSQL and Persistent Storage

PostgreSQL runs inside the AKS cluster as a Kubernetes StatefulSet.

Unlike a Deployment, a StatefulSet provides stable Pod identity and is suitable for workloads requiring persistent storage.

### PostgreSQL resources

| Resource | Name |
|---|---|
| StatefulSet | postgres |
| Pod | postgres-0 |
| Service | postgres |
| Headless Service | postgres-headless |
| Storage Class | managed-csi-retain |
| Persistent Volume Claim | postgres-data-postgres-0 |
| Requested Storage | 10 GiB |

The backend connects to PostgreSQL through Kubernetes Service DNS:

```text
postgres:5432
```

The application database is:

```text
taskflow
```

The PostgreSQL persistent volume is backed by Azure managed storage through the Azure CSI driver.

### Why StatefulSet?

PostgreSQL stores data that must survive container and Pod restarts.

A StatefulSet provides:

- Stable Pod identity.
- Persistent volume association.
- Predictable Pod naming.
- Ordered deployment and termination behavior.

The PostgreSQL database uses a PersistentVolumeClaim to retain its data independently of the PostgreSQL container lifecycle.

### Persistence validation

Persistence was tested by:

1. Creating a test task in the application.
2. Recording the inserted database record.
3. Deleting and recreating the backend Pod.
4. Restarting the PostgreSQL Pod.
5. Verifying that the previously created record was still available.

This validated that database data was retained through the tested Pod lifecycle events.

Note: A single PostgreSQL StatefulSet replica is used in this learning environment. It does not provide database high availability or replication.

---

## 9. Secrets Management with Azure Key Vault

Database credentials are not intended to be stored directly in Kubernetes Deployment environment variables or committed to source control.

Azure Key Vault stores the database credentials.

The backend accesses these credentials through the Secrets Store CSI Driver.

### Integration flow

```text
          Backend Pod
               |
               |
        ServiceAccount
       task-backend-sa
               |
               |
       Azure Workload Identity
               |
               |
         Microsoft Entra ID
               |
               |
          Azure Key Vault
               |
               |
      Secrets Store CSI Driver
               |
               |
        Mounted Secret Files
               |
               |
        Backend Application
```

### Components

**1. Kubernetes ServiceAccount**

The backend uses:

```text
task-backend-sa
```

The ServiceAccount is configured with the appropriate workload identity client ID annotation.

**2. Azure Workload Identity**

The AKS cluster has OIDC enabled.

A federated identity credential connects the Kubernetes ServiceAccount identity to the corresponding Entra ID application identity.

**3. Azure Key Vault**

Key Vault:

```text
kv-taskflow-dev16
```

Stores the database credentials.

**4. Secrets Store CSI Driver**

The CSI driver retrieves secrets from Key Vault and mounts them into the backend container.

Secret mount path:

```text
/mnt/secrets-store
```

The backend reads the database password from the mounted secret file.

This avoids embedding the database password directly in the Deployment manifest.

---

## 10. Kubernetes Networking and Service Discovery

The application uses Kubernetes Services for internal communication.

### Service types

**ClusterIP**

Used for internal communication between application components.

Services:

```text
frontend
backend
postgres
```

**Headless Service**

The PostgreSQL headless Service supports StatefulSet network identity and stable Pod DNS discovery.

Service:

```text
postgres-headless
```

### Kubernetes DNS

The backend connects to PostgreSQL using:

```text
postgres
```

Within the same namespace, Kubernetes DNS resolves the Service name to its ClusterIP.

The fully qualified Service DNS name is:

```text
postgres.taskflow.svc.cluster.local
```

This means the backend does not need to know the IP address of the PostgreSQL Pod.

---

## 11. Deployment and Validation

The following commands are useful when accessing the existing AKS cluster.

### Connect to AKS

```bash
az login

az account set --subscription <SUBSCRIPTION_ID>

az aks get-credentials \
  --resource-group rg-taskflow-k8s-dev \
  --name aks-taskflow-dev
```

For an Entra-authenticated cluster, install and configure `kubelogin` as required by your local environment.

### Verify cluster connectivity

```bash
kubectl get nodes
```

### Create the namespace

```bash
kubectl apply -f kubernetes/namespace.yaml
```

### Apply the ServiceAccount

```bash
kubectl apply -f kubernetes/serviceaccount.yaml
```

### Deploy PostgreSQL

Apply the storage configuration and database resources:

```bash
kubectl apply -f kubernetes/postgres/storageclass.yaml

kubectl apply -f kubernetes/postgres/init-configmap.yaml

kubectl apply -f kubernetes/postgres/headless-service.yaml

kubectl apply -f kubernetes/postgres/postgres-service.yaml

kubectl apply -f kubernetes/postgres/secret-provider.yaml

kubectl apply -f kubernetes/postgres/statefulset.yaml
```

### Deploy backend and frontend

```bash
kubectl apply -f kubernetes/backend/

kubectl apply -f kubernetes/frontend/
```

### Configure ingress

```bash
kubectl apply -f kubernetes/ingress/
```

### Verify Kubernetes resources

```bash
kubectl get all -n taskflow

kubectl get pods -n taskflow

kubectl get deployments -n taskflow

kubectl get services -n taskflow

kubectl get ingress -n taskflow

kubectl get pvc -n taskflow
```

### Check application rollout

```bash
kubectl rollout status deployment/task-frontend -n taskflow

kubectl rollout status deployment/task-backend -n taskflow

kubectl rollout status statefulset/postgres -n taskflow
```

### Inspect logs

Frontend:

```bash
kubectl logs deployment/task-frontend -n taskflow
```

Backend:

```bash
kubectl logs deployment/task-backend -n taskflow
```

PostgreSQL:

```bash
kubectl logs postgres-0 -n taskflow
```

### Inspect Pod details

```bash
kubectl describe pod <POD_NAME> -n taskflow
```

### Verify database persistence

```bash
kubectl get pvc -n taskflow

kubectl get pv
```

The PVC should remain bound to its corresponding PersistentVolume.

---

## 12. CI/CD with GitHub Actions

The project includes a GitHub Actions workflow intended to automate the application delivery process.

Workflow location:

```text
.github/workflows/taskflow-cicd.yml
```

### Pipeline responsibilities

1. Trigger on a push to the `main` branch.
2. Check out the application source code.
3. Authenticate to Azure using GitHub OIDC.
4. Authenticate to Azure Container Registry.
5. Build the frontend Docker image.
6. Build the backend Docker image.
7. Push both images to ACR.
8. Retrieve AKS cluster credentials.
9. Apply the frontend, backend, and ingress manifests.
10. Update the frontend and backend Deployment images.
11. Verify Kubernetes rollout status.

### Image tagging

The intended pipeline uses the Git commit SHA as the image tag.

Example:

```text
acrtaskflowdev16.azurecr.io/taskflow-frontend:<GIT_SHA>

acrtaskflowdev16.azurecr.io/taskflow-backend:<GIT_SHA>
```

This makes deployments traceable to the source code revision.

### Deployment scope

The application CI/CD pipeline manages frontend, backend, and ingress resources.

The PostgreSQL StatefulSet and persistent storage are kept separate from routine application deployments to avoid unnecessarily changing database resources during application releases.

The workflow requires a correctly configured Azure federated identity and the appropriate ACR and AKS permissions before execution.

---

## 13. Important Kubernetes Concepts Demonstrated

| Concept | Implementation |
|---|---|
| Namespace isolation | `taskflow` namespace |
| Deployments | Frontend and backend |
| Replica management | Two replicas each |
| Services | ClusterIP |
| Ingress | Kubernetes Ingress |
| Ingress Controller | AGIC |
| Stateful workloads | PostgreSQL StatefulSet |
| Persistent storage | PVC and Azure CSI |
| Storage provisioning | StorageClass |
| Service discovery | Kubernetes DNS |
| Health checks | Readiness and liveness probes |
| Resource management | CPU and memory requests/limits |
| Workload identity | Azure Workload Identity |
| Secrets management | Azure Key Vault |
| CSI integration | Secrets Store CSI Driver |
| Container registry | Azure Container Registry |
| CI/CD | GitHub Actions |

## 14. Key Learnings

Through this project, the following implementation areas were explored:

- Containerizing independently deployable frontend and backend services.
- Publishing application images to Azure Container Registry.
- Deploying and managing workloads on Azure Kubernetes Service.
- Understanding Kubernetes Deployments, ReplicaSets, Pods, and Services.
- Exposing applications through Application Gateway and AGIC.
- Configuring internal Kubernetes service discovery.
- Running PostgreSQL as a StatefulSet.
- Provisioning persistent storage through Azure CSI.
- Validating database persistence across Pod lifecycle events.
- Integrating Azure Key Vault with Kubernetes workloads.
- Implementing identity-based access using Azure Workload Identity.
- Configuring application readiness and liveness probes.
- Automating application delivery through GitHub Actions.


