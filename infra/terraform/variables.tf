variable "project_id" {
  description = "ID of the Google Cloud project that holds all resources"
  type        = string
}

variable "region" {
  description = "Region for the subnet and the public IP address"
  type        = string
  default     = "us-central1"
}

variable "zone" {
  description = "Zone for the virtual machine"
  type        = string
  default     = "us-central1-a"

  validation {
    condition     = startswith(var.zone, "${var.region}-")
    error_message = "The zone must belong to the selected region."
  }
}

variable "environment" {
  description = "Value of the environment label on the virtual machine"
  type        = string
  default     = "lab"
}

variable "machine_type" {
  description = "Machine type of the virtual machine"
  type        = string
  default     = "e2-medium"
}

variable "disk_size_gb" {
  description = "Boot disk size in GB, up to 30 GB is covered by the Free Tier"
  type        = number
  default     = 30

  validation {
    condition     = var.disk_size_gb >= 20 && var.disk_size_gb <= 30
    error_message = "The disk size must be between 20 and 30 GB."
  }
}

variable "max_run_hours" {
  description = "Number of hours after which the virtual machine stops automatically"
  type        = number
  default     = 3

  validation {
    condition     = var.max_run_hours >= 1 && var.max_run_hours <= 336
    error_message = "The run time limit must be between 1 and 336 hours (14 days)."
  }
}

variable "subnet_cidr" {
  description = "Internal IP range of the subnet"
  type        = string
  default     = "10.10.0.0/24"

  validation {
    condition     = can(cidrhost(var.subnet_cidr, 0))
    error_message = "The subnet range must be a valid CIDR block."
  }
}

variable "ssh_source_ranges" {
  description = "IP ranges allowed to connect over SSH, the default is Identity-Aware Proxy"
  type        = list(string)
  default     = ["35.235.240.0/20"]
}

variable "web_port" {
  description = "Port of the web interface, the same as nodePort in gitops/app/service.yaml"
  type        = number
  default     = 30080

  validation {
    condition     = var.web_port >= 30000 && var.web_port <= 32767
    error_message = "The port must be between 30000 and 32767."
  }
}

variable "grafana_port" {
  description = "Port of the Grafana interface"
  type        = number
  default     = 3000

  validation {
    condition     = var.grafana_port >= 1 && var.grafana_port <= 65535
    error_message = "The port must be between 1 and 65535."
  }
}

variable "grafana_password" {
  description = "Password of the Grafana admin user"
  type        = string
  sensitive   = true

  validation {
    condition     = can(regex("^[A-Za-z0-9_-]{10,}$", var.grafana_password))
    error_message = "The password must have at least 10 characters: Latin letters, digits, hyphens or underscores."
  }
}

variable "argocd_port" {
  description = "Port of the Argo CD interface"
  type        = number
  default     = 30443

  validation {
    condition     = var.argocd_port >= 30000 && var.argocd_port <= 32767
    error_message = "The port must be between 30000 and 32767."
  }
}

variable "app_repository" {
  description = "Git repository with the Docker project"
  type        = string
  default     = "https://github.com/OleksiiStrotksyi-LP/open-data-ai-analytics.git"
}

variable "app_ref" {
  description = "Branch or tag of the repository to deploy"
  type        = string
  default     = "main"
}
