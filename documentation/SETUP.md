# Setup and external integrations

## SMS and notification provider
This browser application opens the device's SMS composer. It cannot confirm message delivery.
For confirmed automatic delivery, integrate an approved provider such as Twilio in the Flask backend using server-side credentials.

## Google Maps
Google Maps links and embeds do not require a frontend API key for the basic URL and iframe features.
Set `VITE_GOOGLE_MAPS_API_KEY` only if a separately authorized Maps JavaScript integration is added.

## MySQL
Create the database using `database/schema.sql`, then set `DATABASE_URL` in `backend/.env`.

## Deployment
Use HTTPS so browser geolocation and PWA features work reliably.
