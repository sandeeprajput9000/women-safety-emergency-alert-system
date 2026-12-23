import pytest
from app import create_app, db

@pytest.fixture
def client():
    app=create_app({'TESTING':True,'SQLALCHEMY_DATABASE_URI':'sqlite:///:memory:','JWT_SECRET_KEY':'test-secret-key-for-tests-at-least-32-bytes','RATELIMIT_ENABLED':False,'RATELIMIT_STORAGE_URI':'memory://'})
    with app.test_client() as c: yield c

def auth(client,email='test@example.com'):
    r=client.post('/api/auth/register',json={'name':'Test User','email':email,'password':'secret123'})
    assert r.status_code==201
    return r.get_json()['token']

def test_register_duplicate_and_login(client):
    auth(client)
    r=client.post('/api/auth/register',json={'name':'Test','email':'test@example.com','password':'secret123'})
    assert r.status_code==409
    r=client.post('/api/auth/login',json={'email':'test@example.com','password':'secret123'})
    assert r.status_code==200

def test_contacts_alerts_and_admin(client):
    token=auth(client)
    h={'Authorization':f'Bearer {token}'}
    r=client.post('/api/contacts',headers=h,json={'name':'Mom','phone':'+919876543210','relationship':'Mother','priority':1})
    assert r.status_code==201
    r=client.post('/api/alerts',headers=h,json={'alert_type':'SOS','mode':'offline','lat':12.3,'lon':77.6,'client_id':'offline-1'})
    assert r.status_code==201
    r=client.get('/api/alerts',headers=h)
    assert r.status_code==200 and len(r.get_json())==1
