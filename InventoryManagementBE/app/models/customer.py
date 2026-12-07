from app import db
from datetime import datetime


class Customer(db.Model):
    __tablename__ = "customers"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20), nullable=True, index=True)
    email = db.Column(db.String(100), nullable=True)
    gst = db.Column(db.String(50), nullable=True)
    address = db.Column(db.String(200), nullable=True)
    customer_type = db.Column(db.String(50), default='regular')
    is_active = db.Column(db.Boolean, default=True, nullable=False)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self, total_spent=0.0, bill_count=0, last_bill_date=None):
        return {
            'id': self.id,
            'customerName': self.name,
            'customerPhone': self.phone or '',
            'customerEmail': self.email or '',
            'customerGST': self.gst or '',
            'customerAddress': self.address or '',
            'customerType': self.customer_type or 'regular',
            'totalSpent': round(float(total_spent or 0), 2),
            'billCount': int(bill_count or 0),
            'lastBillDate': (
                last_bill_date.isoformat() + 'Z'
                if isinstance(last_bill_date, datetime)
                else (last_bill_date or (self.created_at.isoformat() + 'Z' if self.created_at else None))
            ),
            'createdAt': (self.created_at.isoformat() + 'Z') if self.created_at else None,
            'updatedAt': (self.updated_at.isoformat() + 'Z') if self.updated_at else None,
        }
