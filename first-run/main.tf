terraform {
  required_version = ">= 1.4.0, < 2.0.0"
}

variable "greeting" {
  type    = string
  default = "Hello, Terraform"
}

resource "terraform_data" "card" {
  input = var.greeting
}

output "message" {
  value = terraform_data.card.output
}
