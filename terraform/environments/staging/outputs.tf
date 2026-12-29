output "environment" {
  description = "Names and addresses needed to deploy and operate this environment. Contains no secrets."
  value       = module.environment
}
