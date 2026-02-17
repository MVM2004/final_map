const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./maps.db', (err) => {
    if (err) console.error(err);
    else console.log('Connected');
});

db.all('SELECT * FROM places', [], (err, rows) => {
    if (err) console.error(err);
    else {
        console.log('--- PLACES IN DB ---');
        console.log(`Total count: ${rows.length}`);
        rows.forEach(row => {
            console.log(`[${row.type}] ${row.name} (${row.lat}, ${row.lon})`);
        });
    }

    // Check cached routes too just to be sure
    db.all('SELECT * FROM cached_routes', [], (err, rows) => {
        if (err) console.error(err);
        else {
            console.log('\n--- ROUTES IN DB ---');
            console.log(`Total count: ${rows.length}`);
        }
    });
});
