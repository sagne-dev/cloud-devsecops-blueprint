# Lets AWS verify tokens issued by GitHub Actions. An account can have only one, so it is
# shared. It grants no access by itself: each environment has its own role (ADR-003).
resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}
