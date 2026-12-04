terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

variable "expected_account_id" {
  type        = string
  description = "The 12-digit development account ID approved for this lookup."

  validation {
    condition     = can(regex("^[0-9]{12}$", var.expected_account_id))
    error_message = "Use a 12-digit AWS account ID."
  }
}

variable "region" {
  type        = string
  description = "The AWS region containing the existing subnet."
}

variable "subnet_id" {
  type        = string
  description = "An existing subnet your role is allowed to inspect."
}

provider "aws" {
  region              = var.region
  allowed_account_ids = [var.expected_account_id]
}

data "aws_subnet" "app" {
  id = var.subnet_id
}

output "subnet_location" {
  value = {
    availability_zone = data.aws_subnet.app.availability_zone
    vpc_id            = data.aws_subnet.app.vpc_id
  }
}
