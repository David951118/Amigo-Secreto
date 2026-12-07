# Crea (o actualiza) toda la infraestructura de Amigo Secreto en AWS con un solo comando.
#
#   .\infra\desplegar.ps1                                  # solo HTTP, por la IP
#   .\infra\desplegar.ps1 -Dominio amigosecreto.midominio.com
#   .\infra\desplegar.ps1 -Region sa-east-1 -Tipo t2.micro -Llave mi-llave
#
# Requiere AWS CLI configurado (aws configure). Para borrar todo:
#   aws cloudformation delete-stack --stack-name amigo-secreto --region us-east-1

param(
  [string]$Region = 'us-east-1',
  [string]$Pila = 'amigo-secreto',
  [string]$Tipo = 't3.micro',
  [string]$Dominio = '',
  [string]$Llave = ''
)

$plantilla = Join-Path $PSScriptRoot 'aws.yml'

aws cloudformation deploy `
  --region $Region `
  --stack-name $Pila `
  --template-file $plantilla `
  --capabilities CAPABILITY_IAM `
  --parameter-overrides "InstanceType=$Tipo" "DomainName=$Dominio" "KeyName=$Llave"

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
