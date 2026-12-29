output "public_ip" {
  description = "Public IP address of the virtual machine"
  value       = google_compute_address.web.address
}

output "web_url" {
  description = "Address of the web interface"
  value       = "http://${google_compute_address.web.address}:${var.web_port}"
}

output "grafana_url" {
  description = "Address of the Grafana interface"
  value       = "http://${google_compute_address.web.address}:${var.grafana_port}"
}

output "argocd_url" {
  description = "Address of the Argo CD interface"
  value       = "https://${google_compute_address.web.address}:${var.argocd_port}"
}

output "ssh_command" {
  description = "Command that connects to the virtual machine through Identity-Aware Proxy"
  value       = "gcloud compute ssh ${google_compute_instance.app.name} --project=${var.project_id} --zone=${var.zone} --tunnel-through-iap"
}
