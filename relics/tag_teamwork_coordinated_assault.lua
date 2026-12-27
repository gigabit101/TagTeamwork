-- Tag Teamwork 1.3: remember actual summoners across the duel, including graveyard cards.
local function install()
 if not (Duel.GetPlayersCount and Card.GetCardID and Duel.GetTurnCount) then return end
 if Duel.GetPlayersCount(0)~=2 or Duel.GetPlayersCount(1)~=2 or Duel.GetTurnCount()~=0 then return end
 local function seat_of(p)
  local offset = p==0 and (__tag_first_vote_starter_v1 or 0) or 0
  local turns=Duel.GetTurnCount(p)
  if turns==0 then return offset end
  return (turns - (p==0 and 1 or 0) + offset) % 2
 end
 __tag_teamwork_v13=__tag_teamwork_v13 or {summoned={},grave={},departed={},enabled={}}
 local s=__tag_teamwork_v13
 local function register(code,op)
  local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(code) e:SetOperation(op) Duel.RegisterEffect(e,0)
 end
 local function partner(c) return s.summoned[c:GetCardID()]==1-seat_of(0) end
 if not s.enabled.track then
  s.enabled.track=true
  local function record(e,tp,eg)
   for c in eg:Iter() do
    local id=c:GetCardID()
    s.grave[id]=nil s.departed[id]=nil
    if c:IsControler(0) and c:GetSummonPlayer()==0 and c:IsFaceup() then s.summoned[id]=seat_of(0)
    else s.summoned[id]=nil end
   end
  end
  register(EVENT_SUMMON_SUCCESS,record) register(EVENT_SPSUMMON_SUCCESS,record) register(EVENT_FLIP_SUMMON_SUCCESS,record)
  register(EVENT_TO_GRAVE,function(e,tp,eg)
   for c in eg:Iter() do
    local id=c:GetCardID()
    if c:IsPreviousControler(0) and c:IsPreviousLocation(LOCATION_MZONE) then s.grave[id]=s.summoned[id] else s.grave[id]=nil end
   end
  end)
  local function forget(e,tp,eg) for c in eg:Iter() do local id=c:GetCardID() s.grave[id]=nil if c:IsReason(REASON_DESTROY) then s.departed[id]=s.summoned[id] else s.departed[id]=nil end s.summoned[id]=nil end end
  register(EVENT_TO_HAND,forget) register(EVENT_TO_DECK,forget) register(EVENT_REMOVE,forget)
 end
 if not s.enabled.crossfire then
  s.enabled.crossfire=true
  local turn,seen,used=-1,0,false
  register(EVENT_BATTLE_DAMAGE,function(e,tp,eg,ep,ev)
   if ep~=1 or ev<=0 or Duel.GetTurnPlayer()~=0 then return end
   local c=Duel.GetAttacker()
   if not c or not c:IsControler(0) then return end
   local seat=s.summoned[c:GetCardID()]
   if seat~=0 and seat~=1 then return end
   if turn~=Duel.GetTurnCount() then turn,seen,used=Duel.GetTurnCount(),0,false end
   seen=seen|(1<<seat)
   if seen==3 and not used then used=true Relic.Flash() Duel.Damage(1,600,REASON_EFFECT) end
  end)
 end
 if not s.enabled.buddies then
  s.enabled.buddies=true
  local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_PIERCE) e:SetTargetRange(LOCATION_MZONE,0)
  e:SetCondition(function() return Duel.GetTurnPlayer()==0 end)
  e:SetTarget(function(e,c) return c:IsFaceup() and c:IsMonster() and partner(c) end)
  Duel.RegisterEffect(e,0)
 end
end
install()
