from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Module, ModuleWeek
from app.schemas import ModuleCreate, ModuleOut, ModuleWeekCreate, ModuleWeekOut

router = APIRouter(prefix='/modules', tags=['modules'])


def _split_topics(csv: str) -> list[str]:
    return [x.strip() for x in csv.split(',') if x.strip()]


def _module_out(m: Module) -> ModuleOut:
    weeks = sorted(m.weeks, key=lambda w: (w.week_number, w.id))
    return ModuleOut(
        id=m.id,
        name=m.name,
        university=m.university,
        assessment=m.assessment,
        weeks_total=m.weeks_total,
        weeks_completed=m.weeks_completed,
        topics=_split_topics(m.topics_csv),
        weeks=[
            ModuleWeekOut(
                id=w.id,
                module_id=w.module_id,
                week_number=w.week_number,
                title=w.title,
                status=w.status,
                topic=w.topic,
            )
            for w in weeks
        ],
    )


@router.get('', response_model=list[ModuleOut])
def list_modules(db: Session = Depends(get_db)) -> list[ModuleOut]:
    modules = db.query(Module).order_by(Module.id.desc()).all()
    return [_module_out(m) for m in modules]


@router.get('/{module_id}', response_model=ModuleOut)
def get_module(module_id: int, db: Session = Depends(get_db)) -> ModuleOut:
    module = db.query(Module).filter(Module.id == module_id).first()
    if not module:
        raise HTTPException(status_code=404, detail='Module not found')
    return _module_out(module)


@router.post('', response_model=ModuleOut)
def create_module(payload: ModuleCreate, db: Session = Depends(get_db)) -> ModuleOut:
    row = Module(
        name=payload.name,
        university=payload.university,
        assessment=payload.assessment,
        weeks_total=payload.weeks_total,
        weeks_completed=payload.weeks_completed,
        topics_csv=', '.join(payload.topics),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _module_out(row)


@router.get('/{module_id}/weeks', response_model=list[ModuleWeekOut])
def list_module_weeks(module_id: int, db: Session = Depends(get_db)) -> list[ModuleWeekOut]:
    module = db.query(Module).filter(Module.id == module_id).first()
    if not module:
        raise HTTPException(status_code=404, detail='Module not found')
    rows = db.query(ModuleWeek).filter(ModuleWeek.module_id == module_id).order_by(ModuleWeek.week_number.asc(), ModuleWeek.id.asc()).all()
    return [
        ModuleWeekOut(
            id=w.id,
            module_id=w.module_id,
            week_number=w.week_number,
            title=w.title,
            status=w.status,
            topic=w.topic,
        )
        for w in rows
    ]


@router.post('/weeks', response_model=ModuleWeekOut)
def create_module_week(payload: ModuleWeekCreate, db: Session = Depends(get_db)) -> ModuleWeekOut:
    module = db.query(Module).filter(Module.id == payload.module_id).first()
    if not module:
        raise HTTPException(status_code=404, detail='Module not found')

    row = ModuleWeek(
        module_id=payload.module_id,
        week_number=payload.week_number,
        title=payload.title,
        status=payload.status,
        topic=payload.topic,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return ModuleWeekOut(
        id=row.id,
        module_id=row.module_id,
        week_number=row.week_number,
        title=row.title,
        status=row.status,
        topic=row.topic,
    )
