// Shared saving: where the page sends its lists. Empty endpoint = each phone keeps its own copy.
// Today: the small server in server/ on the home PC, through a temporary tunnel (the address changes when the tunnel restarts).
// Supabase alternative (after running supabase.sql): endpoint "https://<ref>.supabase.co/rest/v1/rpc/shop_sync" plus key.
window.SHOP_SYNC = { endpoint: "https://serves-arcade-governments-leaf.trycloudflare.com/sync", key: "" };
