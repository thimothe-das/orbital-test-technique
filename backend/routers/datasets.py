from fastapi import APIRouter, Request

from backend.models.schemas import DatasetInfo, DatasetsResponse

router = APIRouter()


@router.get("/datasets", response_model=DatasetsResponse)
async def list_datasets(req: Request):
    datasets = req.app.state.datasets
    return DatasetsResponse(
        datasets=[
            DatasetInfo(
                name=name,
                rows=df.shape[0],
                columns=df.shape[1],
                column_names=df.columns.tolist(),
            )
            for name, df in datasets.items()
        ]
    )
