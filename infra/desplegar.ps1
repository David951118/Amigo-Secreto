# Crea (o actualiza) toda la infraestructura de Amigo Secreto en AWS con un solo comando.
#
#   .\infra\desplegar.ps1                                  # HTTPS con direccion xxxx.cloudfront.net
#   .\infra\desplegar.ps1 -Dominio amigosecreto.midominio.com
#   .\infra\desplegar.ps1 -Region sa-east-1 -Tipo t2.micro -Llave mi-llave
#   .\infra\desplegar.ps1 -Llave mi-llave -SinRol          # si tu usuario de AWS no puede crear roles IAM
#
# Requiere AWS CLI configurado (aws configure). Para borrar todo:
#   aws cloudformation delete-stack --stack-name amigo-secreto --region us-east-1

param(
  [string]$Region = 'us-east-1',
  [string]$Pila = 'amigo-secreto',
  [string]$Tipo = 't3.micro',
  [string]$Dominio = '',
  [string]$Llave = '',
  # No crea el rol de Session Manager (no requiere permisos de IAM). Exige -Llave para poder entrar.
  [switch]$SinRol
)

if ($SinRol -and -not $Llave) {
  Write-Host 'Con -SinRol debes indicar -Llave: sin rol ni llave no habria como entrar a la instancia.'
  exit 1
}

# AMI mas reciente de Amazon Linux 2023 (x86_64) en la region
$ami = aws ec2 describe-images --region $Region --owners amazon `
  --filters 'Name=name,Values=al2023-ami-2023.*-kernel-*-x86_64' 'Name=state,Values=available' `
  --query 'sort_by(Images,&CreationDate)[-1].ImageId' --output text
if ($LASTEXITCODE -ne 0 -or -not $ami -or $ami -eq 'None') {
  Write-Host 'No se pudo encontrar la imagen de Amazon Linux 2023.'
  exit 1
}

# Lista de IPs de CloudFront: con ella el puerto 80 de la instancia solo le responde a CloudFront
$prefijos = aws ec2 describe-managed-prefix-lists --region $Region `
  --filters 'Name=prefix-list-name,Values=com.amazonaws.global.cloudfront.origin-facing' `
  --query 'PrefixLists[0].PrefixListId' --output text
if ($LASTEXITCODE -ne 0 -or -not $prefijos -or $prefijos -eq 'None') { $prefijos = '' }

$plantilla = Join-Path $PSScriptRoot 'aws.yml'
$ssm = if ($SinRol) { 'false' } else { 'true' }
$argumentos = @(
  'cloudformation', 'deploy',
  '--region', $Region,
  '--stack-name', $Pila,
  '--template-file', $plantilla,
  '--parameter-overrides',
  "ImageId=$ami", "SessionManager=$ssm", "InstanceType=$Tipo", "DomainName=$Dominio", "KeyName=$Llave", "CloudFrontPrefixList=$prefijos"
)
if (-not $SinRol) { $argumentos += @('--capabilities', 'CAPABILITY_IAM') }

aws @argumentos

if ($LASTEXITCODE -ne 0) {
  Write-Host 'El despliegue fallo. Revisa los eventos de la pila en la consola de CloudFormation.'
  exit 1
}

aws cloudformation describe-stacks `
  --region $Region `
  --stack-name $Pila `
  --query 'Stacks[0].Outputs[].[OutputKey,OutputValue]' `
  --output table

Write-Host 'La instancia tarda unos 5-10 minutos en instalar y compilar la app tras crearse.'
