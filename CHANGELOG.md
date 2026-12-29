# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [0.6.0]

### Added
- Kubernetes manifests in `gitops/app/`: namespace, deployment and service of the web interface.
- Argo CD application in `gitops/argocd/application.yaml` with automatic sync, pruning and self-healing.
- `Images` workflow: builds Docker images and publishes them to GitHub Container Registry.
- Prometheus configuration for Kubernetes with container metrics from kubelet.
- Terraform variable `argocd_port` and the `argocd_url` output.
- README: GitOps section. `REPORT.md`: Lab 6 section.

### Changed
- cloud-init installs k3s and Argo CD; the website in Google Cloud is deployed by Argo CD instead of Docker Compose.
- The website in Google Cloud uses port 30080; `max_run_hours` allows up to 336 hours.
- Dashboard panels show containers from both Docker and Kubernetes.

## [0.5.0]

### Added
- Monitoring stack in `monitoring/docker-compose.monitoring.yml`: Prometheus, Grafana, Node Exporter and cAdvisor.
- Web service metrics on `/metrics`: number of HTTP requests and response time.
- Prometheus scrape configuration; Grafana data source and dashboard with eight panels provisioned from files.
- Terraform variables `grafana_port` and `grafana_password`, the `grafana_url` output.
- README: monitoring services, ports, dashboard panels, access to Grafana and Prometheus.
- `REPORT.md`: Lab 5 section.

### Changed
- cloud-init starts the project together with the monitoring stack; the firewall also allows the Grafana port.
- The web service runs one gunicorn worker with four threads, so all requests are counted in one process.

## [0.4.0]

### Added
- Terraform configuration for Google Cloud in `infra/terraform/`: VPC network, subnet, static public IP, firewall rules for the web interface and SSH, and an Ubuntu 24.04 virtual machine.
- `cloud-init.yaml`: installs Docker and the Compose plugin on first boot, clones the repository and runs `docker compose up -d`.
- Input variables with validation, outputs with the public IP, web address and SSH command, `terraform.tfvars.example` and the provider lock file.
- README: deployment to Google Cloud from Cloud Shell, verification and cleanup.
- `REPORT.md`: Lab 4 section.

### Changed
- `.gitignore` excludes Terraform state, variable files and the working directory; `.dockerignore` excludes `infra/`.

## [0.3.0]

### Added
- Dockerfile and pinned `requirements.txt` for each service in `docker/` (`data_load`, `data_quality_analysis`, `data_research`, `visualization`, `web`); images are based on `python:3.13-slim` and run as a non-root user.
- `compose.yaml`: PostgreSQL 17 with a healthcheck, the four data modules started in order via `depends_on` conditions, the web service under gunicorn on port 8080, the `backend` network and the `pgdata` and `figures` volumes.
- `.env.example` with database credentials, web port and the fallback switch; `.dockerignore`.
- README: Docker run instructions, services, ports, network, volumes and environment variables.
- `REPORT.md`: Lab 3 section.

### Changed
- Database schema defined in `src/database.py`: primary keys, the `raw_id` foreign key from `clean_institutions` to `raw_institutions`, ENUM types for categorical columns, NOT NULL constraints and indexes.
- `data_load` recreates the tables on each run, so the schema always matches the code.
- Web interface restyled with Tailwind; the API returns `503` with an explanation while a table is empty or missing.
- `data/README.md`: correct data source link; the fallback dataset is described as the sample CSV.

## [0.2.5]

### Added
- Database layer (`src/database.py`): modules exchange data through the `raw_institutions` and `clean_institutions` tables; SQLite by default, another database via `DATABASE_URL`.
- Web interface: Flask API (`src/web.py`) for both tables and the charts, and a single-page application (`web/`) that shows the data, the data quality summary, the hypothesis checks and the charts.

### Changed
- `data_quality_analysis`, `data_research` and `visualization` read their input from the database instead of CSV files.

## [0.2.0]

### Added
- GitHub Actions CI workflow (`.github/workflows/ci.yml`): runs on push and pull_request to `main` and manually (`workflow_dispatch`) with a module choice; the four modules run in parallel via a matrix; logs, CSV files and charts are uploaded as artifacts.
- Self-hosted runner workflow (`.github/workflows/ci-selfhosted.yml`): manual run of the full pipeline on a local Windows runner with a direct download from the open data portal.
- Fallback dataset (`data/fallback/dataset.csv`): `data_load` uses it when the portal is unreachable and `DATA_LOAD_FALLBACK=1` is set (CI only).
- `artifacts/` added to `.gitignore`.
- `REPORT.md`: Lab 2 section with a comparison of GitHub-hosted and self-hosted runners.

### Fixed
- CI failure caused by the open data portal returning `403 Forbidden` to GitHub-hosted runners.

## [0.1.0]

### Added
- Project structure (`data/`, `notebooks/`, `src/`, `reports/figures/`) and `.gitignore` for Python cache, Jupyter checkpoints, virtual environment, secrets and data folders.
- README: project goal, data source, field descriptions, hypotheses, development environment (Zed, venv) and run order.
- `data_load` module: downloads the dataset on shelters and internet access in educational institutions of Lviv oblast, detects encoding and delimiter, saves a UTF-8 CSV to `data/raw/`.
- `data_quality_analysis` module: data quality report (missing values, duplicates, inconsistent and invalid values) and cleaning; the clean dataset is saved to `data/processed/`.
- `data_research` module: tests three hypotheses and fits a logistic regression model that predicts internet availability in a shelter.
- `visualization` module: four charts saved to `reports/figures/`.
- `REPORT.md` with the analysis results and a description of the Git workflow.

### Fixed
- Merge conflict in `README.md` ("Модулі" section) between `feature/data_quality_analysis` and `feature/data_research`.
- Order of the modules in the README "Модулі" section after the conflict was resolved.
