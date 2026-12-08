# Recruitment OS — Laravel 12 + PHP 8.3 + MySQL 8 (Windows XAMPP Setup)

This directory contains the Laravel 12 PHP, Livewire 3, Spatie Laravel Permission, and MySQL 8 codebase for local Windows XAMPP deployment alongside the live Node/React/Express workspace running in AI Studio.

## Windows XAMPP Installation Commands

```powershell
# 1. Start Apache and MySQL in XAMPP Control Panel
# 2. Create MySQL 8 database
mysql -u root -e "CREATE DATABASE recruitment_os CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 3. Bootstrap a fresh Laravel 12 project and copy /laravel-app files over it
composer create-project laravel/laravel recruitment-os
cd recruitment-os
composer require livewire/livewire spatie/laravel-permission smalot/pdfparser phpoffice/phpword

# 4. Publish Spatie Permission migrations & configure .env
php artisan vendor:publish --provider="Spatie\Permission\PermissionServiceProvider"
copy ..\.env.example .env
php artisan key:generate

# 5. Run MySQL migrations & seed all 14 roles + permissions
php artisan migrate
php artisan db:seed --class=RoleAndPermissionSeeder

# 6. Start Laravel dev server and queue worker
php artisan serve
php artisan queue:work
```
