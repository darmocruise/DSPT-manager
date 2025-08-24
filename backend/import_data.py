import pandas as pd
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv
from pathlib import Path
import uuid
from datetime import datetime

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

async def import_csv_data():
    # Connect to MongoDB
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    # Read CSV file
    df = pd.read_csv('/app/dataset.csv')
    
    # Clean column names (remove spaces and quotes)
    df.columns = df.columns.str.strip().str.replace('"', '').str.replace(' ', '_').str.lower()
    
    # Clean data
    for col in df.columns:
        if df[col].dtype == 'object':
            df[col] = df[col].astype(str).str.strip().str.replace('"', '')
    
    print(f"Columns: {list(df.columns)}")
    print(f"Total records: {len(df)}")
    print("Sample data:")
    print(df.head())
    
    # Clear existing data
    await db.dspt_records.delete_many({})
    
    # Convert DataFrame to list of dictionaries
    records = []
    for _, row in df.iterrows():
        record = {
            'id': str(uuid.uuid4()),
            'code': row.get('code', ''),
            'organisation_name': row.get('organisation_name', ''),
            'status': row.get('status', ''),
            'date_of_publication': row.get('date_of_publication', ''),
            'primary_sector': row.get('primary_sector', ''),
            'integrated_care_board': row.get('integrated_care_board_(where_available,_from_ods)', ''),
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow()
        }
        records.append(record)
    
    # Insert in batches for better performance
    batch_size = 1000
    for i in range(0, len(records), batch_size):
        batch = records[i:i + batch_size]
        await db.dspt_records.insert_many(batch)
        print(f"Inserted batch {i//batch_size + 1}/{(len(records)-1)//batch_size + 1}")
    
    print(f"Successfully imported {len(records)} records")
    
    # Create default users
    await db.users.delete_many({})
    default_users = [
        {
            'id': str(uuid.uuid4()),
            'username': 'admin',
            'password': 'admin123',  # In production, this should be hashed
            'role': 'admin',
            'full_name': 'System Administrator',
            'created_at': datetime.utcnow()
        },
        {
            'id': str(uuid.uuid4()),
            'username': 'editor',
            'password': 'editor123',
            'role': 'editor',
            'full_name': 'Data Editor',
            'created_at': datetime.utcnow()
        },
        {
            'id': str(uuid.uuid4()),
            'username': 'viewer',
            'password': 'viewer123',
            'role': 'viewer',
            'full_name': 'Data Viewer',
            'created_at': datetime.utcnow()
        }
    ]
    
    await db.users.insert_many(default_users)
    print("Created default users: admin/admin123, editor/editor123, viewer/viewer123")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(import_csv_data())