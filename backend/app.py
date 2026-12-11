from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import event
from sqlalchemy.engine import Engine
from sqlalchemy.exc import SQLAlchemyError

app = Flask(__name__)
CORS(app)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///data.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

@event.listens_for(Engine, "connect")
def set_sqlite_pragma(dbapi_connection, connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


# 1. Flights Table Model
class Flight(db.Model):
    __tablename__ = 'flights'
    flight_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    departure_airport = db.Column(db.String(100), nullable=False)
    arrival_airport = db.Column(db.String(100), nullable=False, index=True)
    departure_time = db.Column(db.String(100), nullable=False)
    arrival_time = db.Column(db.String(100), nullable=False)


# 2. Reservations Table Model
class Reservation(db.Model):
    __tablename__ = 'reservations'
    reservation_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    restaurant = db.Column(db.String(100), nullable=False)
    time = db.Column(db.String(100), nullable=False)


# 3. Vacations Table Model (Main Entity Table)
class Vacation(db.Model):
    __tablename__ = 'vacations'
    vacation_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    location = db.Column(db.String(100), nullable=False, index=True)
    start_date = db.Column(db.String(50), nullable=False, index=True)
    end_date = db.Column(db.String(50), nullable=False)
    duration = db.Column(db.Integer, nullable=False)
    flight_id = db.Column(
        db.Integer,
        db.ForeignKey('flights.flight_id', ondelete='SET NULL'),
        nullable=True,
        index=True
    )
    reservation_id = db.Column(
        db.Integer,
        db.ForeignKey('reservations.reservation_id', ondelete='SET NULL'),
        nullable=True,
        index=True
    )


# REQUIREMENT 1: VACATION CRUD ROUTES (WITH TRANSACTIONS)

@app.route('/api/vacations', methods=['GET'])
def get_vacations():
    vacations = Vacation.query.all()
    result = [
        {
            "vacation_id": v.vacation_id,
            "location": v.location,
            "start_date": v.start_date,
            "end_date": v.end_date,
            "duration": v.duration,
            "flight_id": v.flight_id,
            "reservation_id": v.reservation_id
        }
        for v in vacations
    ]
    return jsonify(result), 200


@app.route('/api/vacations', methods=['POST'])
def add_vacation():
    data = request.json
    try:
        new_vacation = Vacation(
            location=data.get('location'),
            start_date=data.get('start_date'),
            end_date=data.get('end_date'),
            duration=int(data.get('duration', 1)),
            flight_id=data.get('flight_id'),
            reservation_id=data.get('reservation_id')
        )
        db.session.add(new_vacation)
        db.session.commit()
        return jsonify({
            "message": "Vacation added successfully!",
            "vacation_id": new_vacation.vacation_id
        }), 201
    except (SQLAlchemyError, ValueError) as e:
        db.session.rollback()
        return jsonify({"error": "Transaction failed and rolled back.", "details": str(e)}), 400


@app.route('/api/vacations/<int:id>', methods=['PUT'])
def update_vacation(id):
    vacation = Vacation.query.get_or_404(id)
    data = request.json
    try:
        vacation.location = data.get('location', vacation.location)
        vacation.start_date = data.get('start_date', vacation.start_date)
        vacation.end_date = data.get('end_date', vacation.end_date)
        if 'duration' in data and data['duration'] is not None:
            vacation.duration = int(data['duration'])
        vacation.flight_id = data.get('flight_id', vacation.flight_id)
        vacation.reservation_id = data.get('reservation_id', vacation.reservation_id)

        db.session.commit()
        return jsonify({"message": "Vacation updated successfully!"}), 200
    except (SQLAlchemyError, ValueError) as e:
        db.session.rollback()
        return jsonify({"error": "Transaction failed and rolled back.", "details": str(e)}), 400


@app.route('/api/vacations/<int:id>', methods=['DELETE'])
def delete_vacation(id):
    vacation = Vacation.query.get_or_404(id)
    try:
        db.session.delete(vacation)
        db.session.commit()
        return jsonify({"message": "Vacation deleted successfully!"}), 200
    except SQLAlchemyError as e:
        db.session.rollback()
        return jsonify({"error": "Transaction failed and rolled back.", "details": str(e)}), 400


# REQUIREMENT 2: REPORT & DYNAMIC DROPDOWNS ROUTES

@app.route('/api/filter-options', methods=['GET'])
def get_filter_options():
    flights = Flight.query.all()
    reservations = Reservation.query.all()

    flights_list = [
        {"flight_id": f.flight_id, "route": f"{f.departure_airport} to {f.arrival_airport}"}
        for f in flights
    ]
    reservations_list = [
        {"reservation_id": r.reservation_id, "restaurant": r.restaurant}
        for r in reservations
    ]

    return jsonify({
        "flights": flights_list,
        "reservations": reservations_list
    }), 200


@app.route('/api/reports/vacations', methods=['GET'])
def vacation_report():
    location_filter = request.args.get('location', '').strip()
    flight_id_filter = request.args.get('flight_id', '').strip()

    query = Vacation.query

    if location_filter:
        query = query.filter(Vacation.location.ilike(f"%{location_filter}%"))
    if flight_id_filter and flight_id_filter.isdigit():
        query = query.filter(Vacation.flight_id == int(flight_id_filter))

    vacations = query.all()

    total_vacations = len(vacations)
    avg_duration = sum(v.duration for v in vacations) / total_vacations if total_vacations > 0 else 0

    report_data = [
        {
            "vacation_id": v.vacation_id,
            "location": v.location,
            "start_date": v.start_date,
            "end_date": v.end_date,
            "duration": v.duration,
            "flight_id": v.flight_id
        }
        for v in vacations
    ]

    return jsonify({
        "total_vacations": total_vacations,
        "average_duration": round(avg_duration, 2),
        "vacations": report_data
    }), 200


if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True, port=5001)