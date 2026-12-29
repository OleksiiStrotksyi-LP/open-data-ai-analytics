terraform {
  required_version = ">= 1.9"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 8.12"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
  zone    = var.zone
}

locals {
  name = "open-data-analytics"

  cloud_init = templatefile("${path.module}/cloud-init.yaml", {
    app_repository   = var.app_repository
    app_ref          = var.app_ref
    app_dir          = "/opt/open-data-ai-analytics"
    grafana_port     = var.grafana_port
    grafana_password = var.grafana_password
    argocd_port      = var.argocd_port
    k3s_version      = "v1.36.8+k3s1"
    argocd_version   = "v3.6.7"
  })
}

resource "google_compute_network" "main" {
  name                    = "${local.name}-network"
  auto_create_subnetworks = false
}

resource "google_compute_subnetwork" "main" {
  name          = "${local.name}-subnet"
  network       = google_compute_network.main.id
  ip_cidr_range = var.subnet_cidr
}

resource "google_compute_address" "web" {
  name = "${local.name}-ip"
}

resource "google_compute_firewall" "web" {
  name          = "${local.name}-allow-web"
  network       = google_compute_network.main.id
  source_ranges = ["0.0.0.0/0"]
  target_tags   = [local.name]

  allow {
    protocol = "tcp"
    ports    = [tostring(var.web_port), tostring(var.grafana_port), tostring(var.argocd_port)]
  }
}

resource "google_compute_firewall" "ssh" {
  name          = "${local.name}-allow-ssh"
  network       = google_compute_network.main.id
  source_ranges = var.ssh_source_ranges
  target_tags   = [local.name]

  allow {
    protocol = "tcp"
    ports    = ["22"]
  }
}

resource "terraform_data" "cloud_init" {
  input = sha256(local.cloud_init)
}

resource "google_compute_instance" "app" {
  name         = "${local.name}-vm"
  machine_type = var.machine_type
  tags         = [local.name]

  labels = {
    project     = local.name
    environment = var.environment
  }

  boot_disk {
    initialize_params {
      image = "ubuntu-os-cloud/ubuntu-2404-lts-amd64"
      size  = var.disk_size_gb
      type  = "pd-standard"
    }
  }

  network_interface {
    subnetwork = google_compute_subnetwork.main.id

    access_config {
      nat_ip = google_compute_address.web.address
    }
  }

  scheduling {
    automatic_restart           = false
    instance_termination_action = "STOP"

    max_run_duration {
      seconds = var.max_run_hours * 3600
    }
  }

  metadata = {
    user-data = local.cloud_init
  }

  lifecycle {
    replace_triggered_by = [terraform_data.cloud_init]
  }
}
