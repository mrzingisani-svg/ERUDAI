# Hosted market data

MANCI Markets uses the Supabase Edge Function `market-data` on hosted sites. Local development continues to use the Node market endpoints for overviews and candles.

The gateway provides public-source exchange rates, crypto prices, South African indicators and published candles. The stock quote form requests a fixed set of US symbols through Treg. Quotes may be delayed. Each symbol is cached for 15 minutes. A database limit permits at most 25 Treg quote requests per UTC day, using the free route. When capacity or an upstream service is unavailable, the page reports the failure.

The Treg team token is stored in Supabase Vault under `manci_treg_token`. Only the service role can execute the secret retrieval and cache functions. Keep the token out of browser code, Git and logs. Rotate the token in Treg and update the Vault secret if it has been exposed.

The Edge Function is public for read-only market data. Its Treg quote symbols and daily request budget are restricted. Deploy the SQL migration and the `market-data` function together. The hosted market gateway does not deploy the separate Node account, chat or tutor server.
