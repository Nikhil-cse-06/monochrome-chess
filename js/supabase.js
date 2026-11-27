// Get your Supabase project details
const SUPABASE_URL = "https://sskrpxphjxaprdqukpri.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_aDIwt5FpFqbDU5XXl7GP7w_0Ya7nYQn";


// Check whether the Supabase library has loaded
if (!window.supabase) {

    console.error("Supabase library not loaded!");

} else {

    // Create the Supabase connection
    window.sb = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
    );

    console.log("Supabase connected successfully!");
}