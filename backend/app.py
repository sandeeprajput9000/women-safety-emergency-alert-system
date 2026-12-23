import os, re, secrets
from datetime import datetime, timedelta, timezone
from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv

load_dotenv()
db = SQLAlchemy()

def utc_now():
    return datetime.now(timezone.utc)

class User(db.Model):
    __tablename__='users'
    id=db.Column(db.Integer,primary_key=True)
    name=db.Column(db.String(120),nullable=False)
    email=db.Column(db.String(255),unique=True,index=True,nullable=False)
    password_hash=db.Column(db.String(255),nullable=False)
    phone=db.Column(db.String(30))
    role=db.Column(db.String(20),default='user',nullable=False)
    created_at=db.Column(db.DateTime,default=utc_now)
    updated_at=db.Column(db.DateTime,default=utc_now,onupdate=utc_now)
    contacts=db.relationship('EmergencyContact',backref='user',lazy=True,cascade='all, delete-orphan')
    alerts=db.relationship('EmergencyAlert',backref='user',lazy=True,cascade='all, delete-orphan')
    def public(self):
        return {'id':self.id,'name':self.name,'email':self.email,'phone':self.phone,'role':self.role}

class EmergencyContact(db.Model):
    __tablename__='emergency_contacts'
    id=db.Column(db.Integer,primary_key=True)
    user_id=db.Column(db.Integer,db.ForeignKey('users.id',ondelete='CASCADE'),nullable=False,index=True)
    name=db.Column(db.String(120),nullable=False)
    phone=db.Column(db.String(30),nullable=False)
    relationship=db.Column(db.String(80))
    priority=db.Column(db.Integer,default=1)
    created_at=db.Column(db.DateTime,default=utc_now)
    updated_at=db.Column(db.DateTime,default=utc_now,onupdate=utc_now)
    def public(self):
        return {'id':self.id,'name':self.name,'phone':self.phone,'relationship':self.relationship,'priority':self.priority}

class EmergencyAlert(db.Model):
    __tablename__='emergency_alerts'
    id=db.Column(db.Integer,primary_key=True)
    client_id=db.Column(db.String(36),unique=True,index=True)
    user_id=db.Column(db.Integer,db.ForeignKey('users.id',ondelete='CASCADE'),nullable=False,index=True)
    latitude=db.Column(db.Float)
    longitude=db.Column(db.Float)
    alert_type=db.Column(db.String(30),nullable=False)
    mode=db.Column(db.String(20),nullable=False)
    delivery_status=db.Column(db.String(40),default='provider_pending')
    created_at=db.Column(db.DateTime,default=utc_now,index=True)
    updated_at=db.Column(db.DateTime,default=utc_now,onupdate=utc_now)
    logs=db.relationship('NotificationLog',backref='alert',lazy=True,cascade='all, delete-orphan')
    def public(self):
        return {'id':self.id,'client_id':self.client_id,'lat':self.latitude,'lon':self.longitude,'alert_type':self.alert_type,'mode':self.mode,'delivery_status':self.delivery_status,'created_at':self.created_at.isoformat()}

class NotificationLog(db.Model):
    __tablename__='notification_logs'
    id=db.Column(db.Integer,primary_key=True)
    alert_id=db.Column(db.Integer,db.ForeignKey('emergency_alerts.id',ondelete='CASCADE'),nullable=False,index=True)
    provider=db.Column(db.String(60))
    recipient=db.Column(db.String(30))
    status=db.Column(db.String(40),nullable=False)
    provider_message_id=db.Column(db.String(120))
    created_at=db.Column(db.DateTime,default=utc_now)

def create_app(config=None):
    app=Flask(__name__)
    app.config['SQLALCHEMY_DATABASE_URI']=os.getenv('DATABASE_URL','sqlite:///women_safety.db')
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS']=False
    app.config['JWT_SECRET_KEY']=os.getenv('JWT_SECRET_KEY') or secrets.token_hex(32)
    app.config['RATELIMIT_STORAGE_URI']=os.getenv('RATELIMIT_STORAGE_URI','memory://')
    app.config['JWT_ACCESS_TOKEN_EXPIRES']=timedelta(hours=12)
    if config: app.config.update(config)
    db.init_app(app)
    JWTManager(app)
    CORS(app,resources={r'/api/*':{'origins':os.getenv('FRONTEND_ORIGINS','http://localhost:5173').split(',')}})
    Limiter(get_remote_address,app=app,default_limits=['200 per hour'])
    with app.app_context(): db.create_all()

    def error(message,status=400): return jsonify(error=message),status
    def current_user(): return db.session.get(User,int(get_jwt_identity()))

    @app.errorhandler(404)
    def not_found(_): return error('Resource not found',404)
    @app.errorhandler(500)
    def server_error(_): return error('Internal server error',500)

    @app.post('/api/auth/register')
    def register():
        data=request.get_json(silent=True) or {}
        name=(data.get('name') or '').strip(); email=(data.get('email') or '').strip().lower(); password=data.get('password') or ''
        if len(name)<2 or not re.match(r'^[^@\s]+@[^@\s]+\.[^@\s]+$',email): return error('A valid name and email are required')
        if len(password)<6: return error('Password must be at least 6 characters')
        if User.query.filter_by(email=email).first(): return error('An account with this email already exists',409)
        user=User(name=name,email=email,password_hash=generate_password_hash(password))
        db.session.add(user); db.session.commit()
        token=create_access_token(identity=str(user.id))
        return jsonify(token=token,user=user.public()),201

    @app.post('/api/auth/login')
    def login():
        data=request.get_json(silent=True) or {}
        email=(data.get('email') or '').strip().lower(); password=data.get('password') or ''
        user=User.query.filter_by(email=email).first()
        if not user or not check_password_hash(user.password_hash,password): return error('Invalid email or password',401)
        return jsonify(token=create_access_token(identity=str(user.id)),user=user.public())

    @app.get('/api/auth/me')
    @jwt_required()
    def me(): return jsonify(current_user().public())

    @app.get('/api/contacts')
    @jwt_required()
    def get_contacts():
        u=current_user(); return jsonify([c.public() for c in EmergencyContact.query.filter_by(user_id=u.id).order_by(EmergencyContact.priority.asc()).all()])

    @app.post('/api/contacts')
    @jwt_required()
    def add_contact():
        data=request.get_json(silent=True) or {}; name=(data.get('name') or '').strip(); phone=(data.get('phone') or '').strip()
        if len(name)<2 or not re.match(r'^[+\d][\d\s-]{7,15}$',phone): return error('Valid name and phone number are required')
        c=EmergencyContact(user_id=current_user().id,name=name,phone=phone,relationship=(data.get('relationship') or '').strip(),priority=max(1,min(3,int(data.get('priority') or 1))))
        db.session.add(c); db.session.commit(); return jsonify(c.public()),201

    @app.put('/api/contacts/<int:contact_id>')
    @jwt_required()
    def update_contact(contact_id):
        c=EmergencyContact.query.filter_by(id=contact_id,user_id=current_user().id).first()
        if not c:return error('Contact not found',404)
        data=request.get_json(silent=True) or {}
        if data.get('name'):c.name=data['name'].strip()
        if data.get('phone'):c.phone=data['phone'].strip()
        if data.get('relationship') is not None:c.relationship=data['relationship'].strip()
        if data.get('priority') is not None:c.priority=max(1,min(3,int(data['priority'])))
        db.session.commit(); return jsonify(c.public())

    @app.delete('/api/contacts/<int:contact_id>')
    @jwt_required()
    def delete_contact(contact_id):
        c=EmergencyContact.query.filter_by(id=contact_id,user_id=current_user().id).first()
        if not c:return error('Contact not found',404)
        db.session.delete(c); db.session.commit(); return jsonify(deleted=True)

    @app.post('/api/alerts')
    @jwt_required()
    def create_alert():
        data=request.get_json(silent=True) or {}
        client_id=data.get('client_id')
        if client_id:
            existing=EmergencyAlert.query.filter_by(client_id=client_id,user_id=current_user().id).first()
            if existing:return jsonify(existing.public()),200
        alert=EmergencyAlert(client_id=client_id,user_id=current_user().id,latitude=data.get('lat'),longitude=data.get('lon'),alert_type=data.get('alert_type','SOS'),mode=data.get('mode','online'),delivery_status='provider_pending')
        db.session.add(alert); db.session.commit(); return jsonify(alert.public()),201

    @app.get('/api/alerts')
    @jwt_required()
    def get_alerts():
        a=EmergencyAlert.query.filter_by(user_id=current_user().id).order_by(EmergencyAlert.created_at.desc()).all();return jsonify([x.public() for x in a])

    @app.get('/api/alerts/<int:alert_id>')
    @jwt_required()
    def get_alert(alert_id):
        a=EmergencyAlert.query.filter_by(id=alert_id,user_id=current_user().id).first()
        if not a:return error('Alert not found',404)
        return jsonify(a.public())

    @app.post('/api/alerts/sync')
    @jwt_required()
    def sync_alerts():
        items=(request.get_json(silent=True) or {}).get('alerts',[]); synced=[]
        for item in items:
            cid=item.get('client_id')
            existing=EmergencyAlert.query.filter_by(client_id=cid,user_id=current_user().id).first() if cid else None
            if existing: synced.append(existing.public()); continue
            alert=EmergencyAlert(client_id=cid,user_id=current_user().id,latitude=item.get('lat'),longitude=item.get('lon'),alert_type=item.get('alert_type','SOS'),mode='offline',delivery_status='pending_sms_open_confirmation')
            db.session.add(alert); db.session.flush(); synced.append(alert.public())
        db.session.commit(); return jsonify(synced=synced)

    @app.get('/api/profile')
    @jwt_required()
    def get_profile(): return jsonify(current_user().public())

    @app.put('/api/profile')
    @jwt_required()
    def update_profile():
        u=current_user(); data=request.get_json(silent=True) or {}
        if data.get('name'):u.name=data['name'].strip()
        if data.get('phone') is not None:u.phone=data['phone'].strip()
        if data.get('email'):
            email=data['email'].strip().lower()
            if email!=u.email and User.query.filter_by(email=email).first():return error('Email already in use',409)
            u.email=email
        db.session.commit();return jsonify(u.public())

    def admin_required():
        u=current_user()
        return u.role=='admin'

    @app.get('/api/admin/users')
    @jwt_required()
    def admin_users():
        if not admin_required():return error('Forbidden',403)
        return jsonify([u.public() for u in User.query.order_by(User.created_at.desc()).all()])

    @app.get('/api/admin/alerts')
    @jwt_required()
    def admin_alerts():
        if not admin_required():return error('Forbidden',403)
        return jsonify([a.public() for a in EmergencyAlert.query.order_by(EmergencyAlert.created_at.desc()).all()])

    return app

app=create_app()
if __name__=='__main__':
    app.run(host='0.0.0.0',port=int(os.getenv('PORT',5000)),debug=os.getenv('FLASK_DEBUG','1')=='1')
