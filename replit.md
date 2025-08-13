# Overview

This is a unified Discord moderation bot built with Discord.js v14 that combines three separate bot systems into a single comprehensive solution. All functionality is contained within a single index.js file for simplified deployment and maintenance. The bot provides server unification, role management, reaction roles with buttons, member tracking, invite tracking, and message counting capabilities across multiple Discord servers.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Bot Framework
- **Discord.js v14**: Primary framework for Discord API interaction
- **Node.js**: Runtime environment
- **Event-driven architecture**: Commands and events are modularized into separate files

## Command System
- **Prefix commands**: Uses `!` prefix for traditional text-based commands
- **Slash commands**: Implements modern Discord slash commands for better UX
- **Modular structure**: Commands are stored in `/commands` directory and dynamically loaded

## Data Storage
- **File-based JSON storage**: Uses local JSON files for persistent data
- **No external database**: Simple file system approach for configuration and user data
- **Data types stored**: Invite tracking, message counts, reaction role configurations

## Event Handling
- **Event-driven responses**: Bot responds to Discord events like member joins, message creation, interactions
- **Auto-role assignment**: Automatically assigns predefined roles to new members
- **Invite tracking**: Tracks which invite was used and assigns corresponding roles

## Key Features
- **Role Management**: Create roles with colors, assign roles to users or all members
- **Reaction Roles**: Button-based role assignment system
- **Member Counter**: Dynamic voice channel that displays current member count
- **Server Unification**: Ability to merge servers and transfer members with roles
- **Avatar Display**: Utility command to show user avatars
- **Message Clearing**: Bulk delete messages with `/clear` command (1-100 messages)
- **Custom Role System**: Personal role customization with `/customize` command
- **Role Hierarchy Management**: Automatic role reordering system
- **Channel Auto-cleaner**: Automatically delete messages in specified channels
- **Role Bulk Deletion**: Delete multiple roles by ID with `!delroles` command

## Configuration Management
- **config.json**: Central configuration file for bot settings
- **Environment variables**: Token management through .env file
- **Guild-specific settings**: Excludes certain guilds from operations

## Permission System
- **Discord permission checks**: Validates user permissions before executing administrative commands
- **Role hierarchy respect**: Follows Discord's role hierarchy rules
- **Administrator-only commands**: Sensitive operations require admin permissions

# External Dependencies

## Core Dependencies
- **discord.js**: Main Discord API wrapper library
- **@discordjs/rest**: REST API client for Discord
- **dotenv**: Environment variable management

## Discord API Integration
- **Gateway Intents**: Configured for guilds, messages, members, invites, reactions, voice, and presence
- **Partials**: Handles partial data for channels and guild members
- **REST API**: Uses Discord's REST endpoints for command registration

## File System Operations
- **fs module**: Native Node.js file system operations for JSON data persistence
- **path module**: Cross-platform path handling

## No External Services
- **Self-contained**: No external databases or third-party APIs
- **Local storage only**: All data stored in local JSON files
- **No cloud dependencies**: Runs entirely on local resources